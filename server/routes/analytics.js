const express = require('express');
const AnalyticsEvent = require('../models/AnalyticsEvent');
const Property = require('../models/Property');
const Enquiry = require('../models/Enquiry');
const { protectAdmin } = require('../middleware/auth');
const { readStore, writeStore } = require('../config/localFallback');
const { getDbStatus, isDbReady } = require('../config/db');
const { text } = require('../utils/validate');

const router = express.Router();

// POST /api/analytics/track (Public telemetry)
router.post('/track', async (req, res) => {
  try {
    const { eventType } = req.body;
    // This endpoint is public, so the stored text is length limited.
    const path = text(req.body.path || '/', 300);
    const propertySlug = text(req.body.propertySlug, 200);
    const propertyTitle = text(req.body.propertyTitle, 200);
    const allowed = ['page_view', 'property_view', 'whatsapp_click', 'floorplan_request', 'enquiry_submit'];
    if (!allowed.includes(eventType)) {
      return res.status(400).json({ message: 'Invalid eventType' });
    }

    if (isDbReady()) {
      await AnalyticsEvent.create({
        eventType,
        path,
        propertySlug,
        propertyTitle,
        userAgent: text(req.headers['user-agent'], 300),
      });
      if (eventType === 'property_view' && propertySlug) {
        await Property.incrementViewsBySlug(propertySlug);
      }
      return res.status(201).json({ tracked: true });
    }

    const store = readStore();
    store.analyticsEvents.unshift({
      _id: `evt-${Date.now()}`,
      eventType,
      path,
      propertySlug,
      propertyTitle,
      createdAt: new Date().toISOString(),
    });
    if (store.analyticsEvents.length > 500) {
      store.analyticsEvents = store.analyticsEvents.slice(0, 500);
    }
    if (eventType === 'property_view' && propertySlug) {
      const prop = store.properties.find((p) => p.slug === propertySlug);
      if (prop) prop.viewsCount = (prop.viewsCount || 0) + 1;
    }
    writeStore(store);
    return res.status(201).json({ tracked: true });
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Tracking failed' });
  }
});

// GET /api/analytics/dashboard (Admin analytics summary)
router.get('/dashboard', protectAdmin, async (req, res) => {
  try {
    if (isDbReady()) {
      const [
        totalProperties,
        totalEnquiries,
        newEnquiries,
        repliedEnquiries,
        eventCounts,
        topProperties,
        recentEvents,
        categoryBreakdown,
      ] = await Promise.all([
        Property.count(),
        Enquiry.count(),
        Enquiry.count('new'),
        Enquiry.count('replied'),
        AnalyticsEvent.countsByType(),
        Property.findTop(5),
        AnalyticsEvent.findRecent(15),
        Property.getCategoryBreakdown(),
      ]);

      return res.json({
        kpis: {
          totalProperties,
          totalEnquiries,
          newEnquiries,
          repliedEnquiries,
          totalPageViews: eventCounts.page_view || 0,
          totalPropertyViews: eventCounts.property_view || 0,
          totalWhatsappClicks: eventCounts.whatsapp_click || 0,
          totalFloorplanRequests: eventCounts.floorplan_request || 0,
        },
        topProperties,
        recentEvents,
        categoryBreakdown,
        db: getDbStatus(),
      });
    }

    const store = readStore();
    const events = store.analyticsEvents || [];
    const props = store.properties || [];
    const enquiries = store.enquiries || [];

    const catMap = {};
    props.forEach((p) => {
      catMap[p.category] = (catMap[p.category] || 0) + 1;
    });

    return res.json({
      kpis: {
        totalProperties: props.length,
        totalEnquiries: enquiries.length,
        newEnquiries: enquiries.filter((e) => e.status === 'new').length,
        repliedEnquiries: enquiries.filter((e) => e.status === 'replied').length,
        totalPageViews: events.filter((e) => e.eventType === 'page_view').length,
        totalPropertyViews: events.filter((e) => e.eventType === 'property_view').length,
        totalWhatsappClicks: events.filter((e) => e.eventType === 'whatsapp_click').length,
        totalFloorplanRequests: events.filter((e) => e.eventType === 'floorplan_request').length,
      },
      topProperties: [...props]
        .sort((a, b) => (b.viewsCount || 0) - (a.viewsCount || 0))
        .slice(0, 5)
        .map(({ title, slug, category, location, priceDisplay, viewsCount, enquiriesCount, status }) => ({
          title,
          slug,
          category,
          location,
          priceDisplay,
          viewsCount,
          enquiriesCount,
          status,
        })),
      recentEvents: events.slice(0, 15),
      categoryBreakdown: Object.entries(catMap).map(([category, count]) => ({ category, count })),
      db: getDbStatus(),
    });
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Failed to load analytics' });
  }
});

module.exports = router;
