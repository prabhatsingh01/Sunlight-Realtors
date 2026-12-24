const express = require('express');
const Enquiry = require('../models/Enquiry');
const Property = require('../models/Property');
const SiteContent = require('../models/SiteContent');
const AnalyticsEvent = require('../models/AnalyticsEvent');
const { protectAdmin } = require('../middleware/auth');
const { readStore, writeStore } = require('../config/localFallback');
const { sendEnquiryReplyEmail, resolveSmtpSettings } = require('../utils/mailer');
const { isDbReady } = require('../config/db');
const { notifyNewEnquiry, escapeHtml } = require('../utils/enquiryNotice');

const router = express.Router();

// POST /api/enquiries (Public contact / floorplan / property enquiry submission)
router.post('/', async (req, res) => {
  try {
    const { fullName, email, mobileNumber, message, sourcePage, propertyId, propertyTitle, botcheck } = req.body;

    // Hidden field that only spam bots fill in
    if (botcheck) return res.status(201).json({ message: 'Thank you! Your inquiry has been received.' });

    if (!fullName || !email || !mobileNumber) {
      return res.status(400).json({ message: 'Full Name, Email Address, and Mobile Number are required' });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(String(email).trim())) {
      return res.status(400).json({ message: 'Please provide a valid email address' });
    }

    const enquiryPayload = {
      fullName: String(fullName).trim(),
      email: String(email).trim().toLowerCase(),
      mobileNumber: String(mobileNumber).trim(),
      message: String(message || '').trim(),
      sourcePage: String(sourcePage || 'Contact Us').trim(),
      propertyId: propertyId ? String(propertyId).trim() : null,
      propertyTitle: String(propertyTitle || '').trim(),
      status: 'new',
      replies: [],
    };

    if (isDbReady()) {
      let validPropertyId = null;
      if (enquiryPayload.propertyId) {
        const matchedProp = await Property.findBySlugOrId(enquiryPayload.propertyId);
        if (matchedProp) {
          validPropertyId = matchedProp.id;
        }
      }

      const created = await Enquiry.create({
        ...enquiryPayload,
        propertyId: validPropertyId,
      });

      if (validPropertyId) {
        await Property.incrementEnquiriesById(validPropertyId);
      }

      await AnalyticsEvent.create({
        eventType: 'enquiry_submit',
        path: enquiryPayload.sourcePage,
        propertyTitle: enquiryPayload.propertyTitle,
      });

      await notifyNewEnquiry(enquiryPayload, (await SiteContent.getMain())?.smtpConfig);

      return res.status(201).json({
        enquiry: created,
        message: 'Thank you! Your inquiry has been received. Our team will get back to you shortly.',
      });
    }

    const store = readStore();
    const created = {
      ...enquiryPayload,
      _id: `enq-${Date.now()}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    store.enquiries.unshift(created);
    if (propertyId || propertyTitle) {
      const prop = store.properties.find((p) => p._id === propertyId || p.title === propertyTitle);
      if (prop) prop.enquiriesCount = (prop.enquiriesCount || 0) + 1;
    }
    store.analyticsEvents.unshift({
      _id: `evt-${Date.now()}`,
      eventType: 'enquiry_submit',
      path: enquiryPayload.sourcePage,
      propertyTitle: enquiryPayload.propertyTitle,
      createdAt: new Date().toISOString(),
    });
    writeStore(store);
    await notifyNewEnquiry(enquiryPayload, store.siteContent?.smtpConfig);
    return res.status(201).json({
      enquiry: created,
      message: 'Thank you! Your inquiry has been received. Our team will get back to you shortly.',
    });
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Failed to submit enquiry' });
  }
});

// GET /api/enquiries (Admin list all enquiries + SMTP config summary)
router.get('/', protectAdmin, async (req, res) => {
  try {
    if (isDbReady()) {
      const [enquiries, siteDoc] = await Promise.all([Enquiry.findAll(), SiteContent.getMain()]);
      const smtp = resolveSmtpSettings(siteDoc?.smtpConfig || {});
      return res.json({
        enquiries,
        smtpConfigured: smtp.isConfigured,
        smtpFromEmail: smtp.fromEmail,
      });
    }

    const store = readStore();
    const smtp = resolveSmtpSettings(store.siteContent?.smtpConfig || {});
    return res.json({
      enquiries: store.enquiries,
      smtpConfigured: smtp.isConfigured,
      smtpFromEmail: smtp.fromEmail,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Failed to fetch enquiries' });
  }
});

// POST /api/enquiries/:id/reply (Admin reply via SMTP)
router.post('/:id/reply', protectAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { subject, body } = req.body;

    if (!subject || !body) {
      return res.status(400).json({ message: 'Reply subject and message body are required' });
    }

    let enquiry;
    let dbSmtpConfig = {};

    if (isDbReady()) {
      enquiry = await Enquiry.findById(id);
      if (!enquiry) return res.status(404).json({ message: 'Enquiry not found' });
      const siteDoc = await SiteContent.getMain();
      dbSmtpConfig = siteDoc?.smtpConfig || {};
    } else {
      const store = readStore();
      enquiry = store.enquiries.find((e) => e._id === id);
      if (!enquiry) return res.status(404).json({ message: 'Enquiry not found' });
      dbSmtpConfig = store.siteContent?.smtpConfig || {};
    }

    const htmlBody = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #1E293B;">
        <div style="background: #0B1E4B; padding: 20px 24px; border-bottom: 4px solid #F39C12;">
          <h2 style="color: #FFFFFF; margin: 0; font-size: 20px;">SUNLIGHT REALTORS</h2>
          <p style="color: #F39C12; margin: 4px 0 0; font-size: 13px; font-style: italic;">We Deliver Promises</p>
        </div>
        <div style="padding: 24px; background: #FFFFFF; border: 1px solid #E5E7EB;">
          <p>Dear ${escapeHtml(enquiry.fullName)},</p>
          <div style="white-space: pre-line; line-height: 1.6;">${body}</div>
          <hr style="margin: 24px 0; border: none; border-top: 1px solid #E5E7EB;" />
          <p style="font-size: 12px; color: #64748B;">
            Sunlight Realtors | 1214 Sec 52 Gurugram<br/>
            Phone: +91 821 0025 303 | Email: sunlightrealtors@gmail.com
          </p>
        </div>
      </div>
    `;

    const mailResult = await sendEnquiryReplyEmail({
      to: enquiry.email,
      subject,
      text: `Dear ${enquiry.fullName},\n\n${body}\n\nRegards,\nSunlight Realtors\n+91 821 0025 303 | sunlightrealtors@gmail.com`,
      html: htmlBody,
      dbSmtpConfig,
    });

    const replyRecord = {
      subject,
      body,
      sentTo: enquiry.email,
      sentBy: req.user?.email || 'Admin',
      sentAt: new Date().toISOString(),
      smtpMessageId: mailResult.messageId,
      deliveryMode: mailResult.deliveryMode,
    };

    if (isDbReady()) {
      enquiry = await Enquiry.addReply(id, replyRecord);
    } else {
      const store = readStore();
      const target = store.enquiries.find((e) => e._id === id);
      target.replies.push(replyRecord);
      target.status = 'replied';
      target.updatedAt = new Date().toISOString();
      writeStore(store);
      enquiry = target;
    }

    return res.json({
      enquiry,
      mailResult,
      message: mailResult.sent
        ? `Reply sent via SMTP to ${enquiry.email}`
        : `Reply logged (${mailResult.reason})`,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Failed to send reply' });
  }
});

// PATCH /api/enquiries/:id/status
router.patch('/:id/status', protectAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    if (!['new', 'replied', 'closed'].includes(status)) {
      return res.status(400).json({ message: 'Invalid enquiry status' });
    }

    if (isDbReady()) {
      const updated = await Enquiry.updateStatus(id, status);
      if (!updated) return res.status(404).json({ message: 'Enquiry not found' });
      return res.json({ enquiry: updated });
    }

    const store = readStore();
    const item = store.enquiries.find((e) => e._id === id);
    if (!item) return res.status(404).json({ message: 'Enquiry not found' });
    item.status = status;
    item.updatedAt = new Date().toISOString();
    writeStore(store);
    return res.json({ enquiry: item });
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Failed to update status' });
  }
});

module.exports = router;
