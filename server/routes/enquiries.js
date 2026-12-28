const express = require('express');
const crypto = require('crypto');
const Enquiry = require('../models/Enquiry');
const Property = require('../models/Property');
const SiteContent = require('../models/SiteContent');
const AnalyticsEvent = require('../models/AnalyticsEvent');
const { protectAdmin } = require('../middleware/auth');
const { readStore, writeStore } = require('../config/localFallback');
const { sendEnquiryReplyEmail, resolveSmtpSettings } = require('../utils/mailer');
const { isDbReady } = require('../config/db');
const { notifyNewEnquiry, escapeHtml } = require('../utils/enquiryNotice');
const storage = require('../utils/storage');
const { signShare } = require('./media');
const { badRequest, isEmail, normalizePhone, text } = require('../utils/validate');
const { withDefaults } = require('../config/contentDefaults');

const router = express.Router();

// Gmail rejects messages over 25 MB and encoding adds about a third.
const MAX_ATTACHMENT_TOTAL = 18 * 1024 * 1024;

const referenceFor = (id) => `ENQ-${String(id).replace(/^enq-/, '').replace(/-/g, '').slice(0, 8).toUpperCase()}`;
const present = (enquiry) => enquiry && { ...enquiry, reference: referenceFor(enquiry._id) };

const sendError = (res, error, fallback) => {
  if (!error.status) console.error('[Enquiries]', error);
  return res.status(error.status || 500).json({ message: error.status ? error.message : fallback });
};

const getContent = async () =>
  withDefaults((isDbReady() ? await SiteContent.getMain() : readStore().siteContent) || {});

const findProperty = async (idOrSlug) => {
  if (!idOrSlug) return null;
  if (isDbReady()) return Property.findBySlugOrId(idOrSlug);
  return readStore().properties.find((p) => p._id === idOrSlug || p.slug === idOrSlug) || null;
};

const findEnquiry = async (id) => {
  const enquiry = isDbReady() ? await Enquiry.findById(id) : readStore().enquiries.find((e) => e._id === id);
  if (!enquiry) throw Object.assign(new Error('Enquiry not found'), { status: 404 });
  return enquiry;
};

const addToHistory = async (id, record, markReplied) => {
  if (isDbReady()) return Enquiry.addReply(id, record, markReplied);
  const store = readStore();
  const target = store.enquiries.find((e) => e._id === id);
  target.replies = [...(target.replies || []), record];
  if (markReplied) target.status = 'replied';
  target.updatedAt = new Date().toISOString();
  writeStore(store);
  return target;
};

const loadAttachments = async (ids) => {
  if (ids === undefined) return [];
  if (!Array.isArray(ids) || ids.length > 10) throw badRequest('Attach at most 10 files');
  const files = [];
  for (const id of [...new Set(ids)]) {
    const file = await storage.get(id);
    if (!file || !file.complete) throw badRequest('An attachment is no longer available. Please add it again');
    files.push(file);
  }
  if (files.reduce((sum, f) => sum + f.size, 0) > MAX_ATTACHMENT_TOTAL) {
    throw badRequest('Attachments are over 18 MB in total. Email cannot carry that much');
  }
  return files;
};

const summarize = (f) => ({ id: f.id, name: f.originalName, size: f.size, mimeType: f.mimeType, url: storage.mediaUrl(f) });

// POST /api/enquiries (Public contact / floorplan / property enquiry submission)
router.post('/', async (req, res) => {
  try {
    const { botcheck } = req.body;

    // Hidden field that only spam bots fill in
    if (botcheck) return res.status(201).json({ message: 'Thank you! Your inquiry has been received.' });

    const fullName = text(req.body.fullName, 120);
    const email = text(req.body.email, 160).toLowerCase();
    const mobileNumber = text(req.body.mobileNumber, 30);
    if (!fullName || !email || !mobileNumber) {
      throw badRequest('Full Name, Email Address, and Mobile Number are required');
    }
    if (!isEmail(email)) throw badRequest('Please provide a valid email address');
    if (!normalizePhone(mobileNumber)) {
      throw badRequest('Please provide a valid mobile number (10 digits, or with country code)');
    }

    const visitDate = text(req.body.visitDate, 40);
    if (visitDate && !/^\d{4}-\d{2}-\d{2}( \d{2}:\d{2})?$/.test(visitDate)) throw badRequest('Choose a valid visit date');

    // The listing named by the visitor is looked up so the enquiry carries its real id and title.
    const property = await findProperty(text(req.body.propertyId, 100));
    const enquiryPayload = {
      fullName,
      email,
      mobileNumber,
      message: text(req.body.message, 4000),
      sourcePage: text(req.body.sourcePage, 100) || 'Contact Us',
      propertyId: property?._id || null,
      propertyTitle: property?.title || text(req.body.propertyTitle, 200),
      visitDate,
      visitMode: visitDate ? (req.body.visitMode === 'Video tour' ? 'Video tour' : 'At the site') : '',
      status: 'new',
      replies: [],
    };

    const content = await getContent();
    let created;
    if (isDbReady()) {
      created = await Enquiry.create(enquiryPayload);
      if (property) await Property.incrementEnquiriesById(property._id);
      await AnalyticsEvent.create({
        eventType: 'enquiry_submit',
        path: enquiryPayload.sourcePage,
        propertyTitle: enquiryPayload.propertyTitle,
      });
    } else {
      const store = readStore();
      created = {
        ...enquiryPayload,
        _id: `enq-${crypto.randomUUID()}`,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      store.enquiries.unshift(created);
      const listing = property && store.properties.find((p) => p._id === property._id);
      if (listing) listing.enquiriesCount = (listing.enquiriesCount || 0) + 1;
      store.analyticsEvents.unshift({
        _id: `evt-${Date.now()}`,
        eventType: 'enquiry_submit',
        path: enquiryPayload.sourcePage,
        propertyTitle: enquiryPayload.propertyTitle,
        createdAt: new Date().toISOString(),
      });
      writeStore(store);
    }

    await notifyNewEnquiry({ ...enquiryPayload, reference: referenceFor(created._id) }, content.smtpConfig);

    return res.status(201).json({
      enquiry: { _id: created._id, reference: referenceFor(created._id) },
      message: content.enquiryForm.successMessage,
    });
  } catch (error) {
    return sendError(res, error, 'Failed to submit enquiry');
  }
});

// GET /api/enquiries (Admin list all enquiries + SMTP config summary)
router.get('/', protectAdmin, async (req, res) => {
  try {
    res.set('Cache-Control', 'no-store');
    const content = await getContent();
    const enquiries = isDbReady() ? await Enquiry.findAll() : readStore().enquiries;
    const smtp = resolveSmtpSettings(content.smtpConfig || {});
    return res.json({
      enquiries: enquiries.map(present),
      smtpConfigured: smtp.isConfigured,
      smtpFromEmail: smtp.fromEmail,
    });
  } catch (error) {
    return sendError(res, error, 'Failed to fetch enquiries');
  }
});

// POST /api/enquiries/:id/reply (Admin reply via SMTP, with optional attachments)
router.post('/:id/reply', protectAdmin, async (req, res) => {
  try {
    const subject = text(req.body.subject, 250).replace(/[\r\n]+/g, ' ');
    const body = text(req.body.body, 10000);
    if (!subject || !body) throw badRequest('Reply subject and message body are required');

    const enquiry = await findEnquiry(req.params.id);
    const files = await loadAttachments(req.body.attachmentIds);
    const content = await getContent();
    const brand = content.brand || {};
    const reference = referenceFor(enquiry._id);

    const contactLine = `${brand.topPhone || '+91 821 0025 303'} | ${brand.topEmail || 'sunlightrealtors@gmail.com'}`;
    const htmlBody = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #1E293B;">
        <div style="background: #0B1E4B; padding: 20px 24px; border-bottom: 4px solid #F39C12;">
          <h2 style="color: #FFFFFF; margin: 0; font-size: 20px;">${escapeHtml((brand.name || 'Sunlight Realtors').toUpperCase())}</h2>
          <p style="color: #F39C12; margin: 4px 0 0; font-size: 13px; font-style: italic;">${escapeHtml(brand.tagline || 'We Deliver Promises')}</p>
        </div>
        <div style="padding: 24px; background: #FFFFFF; border: 1px solid #E5E7EB;">
          <p>Dear ${escapeHtml(enquiry.fullName)},</p>
          <div style="white-space: pre-line; line-height: 1.6;">${escapeHtml(body)}</div>
          <hr style="margin: 24px 0; border: none; border-top: 1px solid #E5E7EB;" />
          <p style="font-size: 12px; color: #64748B;">
            Reference: ${reference}<br/>
            ${escapeHtml(brand.name || 'Sunlight Realtors')} | ${escapeHtml(brand.address || '1214 Sec 52 Gurugram')}<br/>
            ${escapeHtml(contactLine)}
          </p>
        </div>
      </div>
    `;

    const attachments = [];
    for (const file of files) {
      attachments.push({ filename: file.originalName, contentType: file.mimeType, content: await storage.readAll(file) });
    }

    const record = {
      channel: 'email',
      subject,
      body,
      sentTo: enquiry.email,
      sentBy: req.user?.email || 'Admin',
      sentAt: new Date().toISOString(),
      attachments: files.map(summarize),
    };

    let mailResult;
    try {
      mailResult = await sendEnquiryReplyEmail({
        to: enquiry.email,
        replyTo: brand.topEmail,
        subject,
        text: `Dear ${enquiry.fullName},\n\n${body}\n\nReference: ${reference}\n\nRegards,\n${brand.name || 'Sunlight Realtors'}\n${contactLine}`,
        html: htmlBody,
        attachments,
        dbSmtpConfig: content.smtpConfig || {},
      });
    } catch (error) {
      console.error('[Reply Mail Error]', error.message);
      const failed = await addToHistory(enquiry._id, { ...record, deliveryMode: 'failed' }, false);
      return res.status(502).json({
        enquiry: present(failed),
        message: `The email was not sent: ${error.message}`,
      });
    }

    const updated = await addToHistory(
      enquiry._id,
      { ...record, smtpMessageId: mailResult.messageId, deliveryMode: mailResult.sent ? 'smtp' : 'not sent' },
      mailResult.sent
    );

    return res.json({
      enquiry: present(updated),
      mailResult,
      message: mailResult.sent
        ? `Email accepted by the mail server for ${enquiry.email}`
        : `Saved but NOT sent: ${mailResult.reason}`,
    });
  } catch (error) {
    return sendError(res, error, 'Failed to send reply');
  }
});

// POST /api/enquiries/:id/whatsapp — builds a click-to-chat link; WhatsApp itself sends nothing until the admin does
router.post('/:id/whatsapp', protectAdmin, async (req, res) => {
  try {
    const message = text(req.body.message, 3000);
    if (!message) throw badRequest('Write the WhatsApp message first');

    const enquiry = await findEnquiry(req.params.id);
    const phone = normalizePhone(enquiry.mobileNumber);
    if (!phone) throw badRequest(`"${enquiry.mobileNumber}" is not a usable WhatsApp number`);

    const files = await loadAttachments(req.body.attachmentIds);
    // the links must open on the host that answers /api
    const siteUrl = (process.env.PUBLIC_API_URL || process.env.SITE_URL || `${req.protocol}://${req.get('host')}`).replace(/\/+$/, '');
    const links = files.map((f) => `${f.originalName}: ${siteUrl}${storage.mediaUrl(f)}?share=${signShare(f.id)}`);
    const finalText = links.length ? `${message}\n\nDocuments (links valid for 7 days):\n${links.join('\n')}` : message;

    const updated = await addToHistory(
      enquiry._id,
      {
        channel: 'whatsapp',
        body: message,
        sentTo: `+${phone}`,
        sentBy: req.user?.email || 'Admin',
        sentAt: new Date().toISOString(),
        deliveryMode: 'opened in WhatsApp',
        attachments: files.map(summarize),
      },
      false
    );

    return res.json({
      url: `https://wa.me/${phone}?text=${encodeURIComponent(finalText)}`,
      enquiry: present(updated),
      message: 'WhatsApp opened with your message. It is sent only when you press Send there.',
    });
  } catch (error) {
    return sendError(res, error, 'Failed to prepare the WhatsApp message');
  }
});

// PATCH /api/enquiries/:id/status
router.patch('/:id/status', protectAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    if (!['new', 'replied', 'closed'].includes(status)) throw badRequest('Invalid enquiry status');

    if (isDbReady()) {
      const updated = await Enquiry.updateStatus(id, status);
      if (!updated) return res.status(404).json({ message: 'Enquiry not found' });
      return res.json({ enquiry: present(updated) });
    }

    const store = readStore();
    const item = store.enquiries.find((e) => e._id === id);
    if (!item) return res.status(404).json({ message: 'Enquiry not found' });
    item.status = status;
    item.updatedAt = new Date().toISOString();
    writeStore(store);
    return res.json({ enquiry: present(item) });
  } catch (error) {
    return sendError(res, error, 'Failed to update status');
  }
});

module.exports = router;
