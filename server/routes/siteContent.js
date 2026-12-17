const express = require('express');
const SiteContent = require('../models/SiteContent');
const { protectAdmin } = require('../middleware/auth');
const { DEFAULT_SITE_CONTENT } = require('../config/seedData');
const { readStore, writeStore } = require('../config/localFallback');
const { resolveSmtpSettings } = require('../utils/mailer');
const { isDbReady } = require('../config/db');

const router = express.Router();

const sanitizePublicContent = (content) => {
  const copy = JSON.parse(JSON.stringify(content));
  delete copy.smtpConfig;
  return copy;
};

// GET /api/site-content (Public)
router.get('/', async (req, res) => {
  try {
    res.set('Cache-Control', 'public, max-age=30, s-maxage=120, stale-while-revalidate=600');
    if (isDbReady()) {
      let doc = await SiteContent.getMain();
      if (!doc) {
        doc = await SiteContent.createMain(DEFAULT_SITE_CONTENT);
      }
      return res.json({ content: sanitizePublicContent(doc) });
    }

    const store = readStore();
    return res.json({ content: sanitizePublicContent(store.siteContent) });
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Failed to load site content' });
  }
});

// GET /api/site-content/admin (Admin full settings + SMTP status without exposing raw pass)
router.get('/admin', protectAdmin, async (req, res) => {
  try {
    res.set('Cache-Control', 'no-store');
    let raw;
    if (isDbReady()) {
      let doc = await SiteContent.getMain();
      if (!doc) doc = await SiteContent.createMain(DEFAULT_SITE_CONTENT);
      raw = doc;
    } else {
      raw = readStore().siteContent;
    }

    const smtpStatus = resolveSmtpSettings(raw.smtpConfig || {});
    const safeContent = {
      ...raw,
      smtpConfig: {
        ...(raw.smtpConfig || {}),
        pass: raw.smtpConfig?.pass ? '••••••••' : '',
        hasPasswordConfigured: Boolean(raw.smtpConfig?.pass || process.env.SMTP_PASS),
        effectiveConfigured: smtpStatus.isConfigured,
        effectiveHost: smtpStatus.host,
        effectiveUser: smtpStatus.user,
      },
    };
    return res.json({ content: safeContent });
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Failed to load admin content' });
  }
});

// PUT /api/site-content (Admin update website content / CMS)
router.put('/', protectAdmin, async (req, res) => {
  try {
    const incoming = { ...req.body };
    delete incoming._id;
    delete incoming.id;
    delete incoming.key;

    if (isDbReady()) {
      const existing = await SiteContent.getMain();
      if (incoming.smtpConfig && incoming.smtpConfig.pass === '••••••••' && existing?.smtpConfig?.pass) {
        incoming.smtpConfig.pass = existing.smtpConfig.pass;
      }
      const updated = await SiteContent.upsertMain(incoming, DEFAULT_SITE_CONTENT);
      return res.json({ content: sanitizePublicContent(updated), message: 'Website content updated' });
    }

    const store = readStore();
    if (incoming.smtpConfig && incoming.smtpConfig.pass === '••••••••' && store.siteContent?.smtpConfig?.pass) {
      incoming.smtpConfig.pass = store.siteContent.smtpConfig.pass;
    }
    store.siteContent = {
      ...store.siteContent,
      ...incoming,
      updatedAt: new Date().toISOString(),
    };
    writeStore(store);
    return res.json({ content: sanitizePublicContent(store.siteContent), message: 'Website content updated' });
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Failed to update site content' });
  }
});

module.exports = router;
