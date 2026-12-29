const express = require('express');
const SiteContent = require('../models/SiteContent');
const { protectAdmin } = require('../middleware/auth');
const { DEFAULT_SITE_CONTENT } = require('../config/seedData');
const { EXTRA_KEYS, withDefaults } = require('../config/contentDefaults');
const { readStore, writeStore } = require('../config/localFallback');
const { resolveSmtpSettings } = require('../utils/mailer');
const { isDbReady } = require('../config/db');
const storage = require('../utils/storage');
const { badRequest, isSafeUrl, isEmail, embedSrc } = require('../utils/validate');

const router = express.Router();
const MASK = '••••••••';

const LIST_KEYS = ['pillars', 'categories', 'builders'];
const OBJECT_KEYS = [
  'brand', 'homeHero', 'buildingDreams', 'whyChooseUs', 'feedbackSection', 'contactPage', 'footer', 'smtpConfig',
  ...EXTRA_KEYS,
];

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

// Unpublished entries in any list stay in the CMS but never reach visitors.
const publishedOnly = (value) => {
  if (Array.isArray(value)) return value.filter((v) => !(isObject(v) && v.published === false)).map(publishedOnly);
  if (isObject(value)) return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, publishedOnly(v)]));
  return value;
};

const sanitizePublicContent = (content) => {
  const copy = JSON.parse(JSON.stringify(withDefaults(content)));
  delete copy.smtpConfig;
  return publishedOnly(copy);
};

// Rejects script links anywhere in the submitted content.
const assertSafeLinks = (value, key = '') => {
  if (Array.isArray(value)) value.forEach((v) => assertSafeLinks(v, key));
  else if (isObject(value)) Object.entries(value).forEach(([k, v]) => assertSafeLinks(v, k));
  else if (typeof value === 'string' && /(url|image|images|link)$/i.test(key) && !isSafeUrl(value)) {
    throw badRequest(`"${value.slice(0, 60)}" is not a valid link. Use a path starting with / or an http(s) address`);
  }
};

const validateContent = (incoming) => {
  for (const key of Object.keys(incoming)) {
    if (LIST_KEYS.includes(key)) {
      if (!Array.isArray(incoming[key])) throw badRequest(`${key} must be a list`);
    } else if (OBJECT_KEYS.includes(key)) {
      if (!isObject(incoming[key])) throw badRequest(`${key} has the wrong format`);
    } else {
      delete incoming[key];
    }
  }
  if (incoming.contactPage?.mapEmbedUrl) incoming.contactPage.mapEmbedUrl = embedSrc(incoming.contactPage.mapEmbedUrl);
  assertSafeLinks(incoming);
  if (incoming.brand && incoming.brand.topEmail && !isEmail(incoming.brand.topEmail)) {
    throw badRequest('Primary Email is not a valid email address');
  }
  for (const key of ['categories', 'builders']) {
    for (const item of incoming[key] || []) {
      if (!String(item?.name || '').trim()) throw badRequest(`Every entry in ${key} needs a name`);
    }
  }
  const max = incoming.featuredSettings?.maxItems;
  if (max !== undefined && !(Number.isInteger(Number(max)) && Number(max) >= 1 && Number(max) <= 24)) {
    throw badRequest('Maximum featured projects must be between 1 and 24');
  }
  const bigha = incoming.measurement?.bighaSqYards;
  if (bigha !== undefined && bigha !== '' && !(Number(bigha) > 0)) {
    throw badRequest('Square yards per Bigha must be a positive number');
  }
};

const loadContent = async () => {
  if (!isDbReady()) return readStore().siteContent;
  return (await SiteContent.getMain()) || SiteContent.createMain(DEFAULT_SITE_CONTENT);
};

const sendError = (res, error, fallback) => {
  if (!error.status) console.error('[Site Content]', error);
  return res.status(error.status || 500).json({ message: error.status ? error.message : fallback });
};

// GET /api/site-content (Public)
router.get('/', async (req, res) => {
  try {
    res.set('Cache-Control', 'no-cache');
    return res.json({ content: sanitizePublicContent(await loadContent()) });
  } catch (error) {
    return sendError(res, error, 'Failed to load site content');
  }
});

// GET /api/site-content/admin (Admin full settings + SMTP status without exposing raw pass)
router.get('/admin', protectAdmin, async (req, res) => {
  try {
    res.set('Cache-Control', 'no-store');
    const raw = withDefaults(await loadContent());
    const smtpStatus = resolveSmtpSettings(raw.smtpConfig || {});
    const safeContent = {
      ...raw,
      smtpConfig: {
        ...(raw.smtpConfig || {}),
        pass: raw.smtpConfig?.pass ? MASK : '',
        hasPasswordConfigured: Boolean(raw.smtpConfig?.pass || process.env.SMTP_PASS),
        effectiveConfigured: smtpStatus.isConfigured,
        effectiveHost: smtpStatus.host,
        effectiveUser: smtpStatus.user,
      },
    };
    return res.json({ content: safeContent });
  } catch (error) {
    return sendError(res, error, 'Failed to load admin content');
  }
});

// PUT /api/site-content (Admin update website content / CMS)
router.put('/', protectAdmin, async (req, res) => {
  try {
    const incoming = { ...req.body };
    validateContent(incoming);

    const existing = await loadContent();
    if (incoming.smtpConfig) {
      if (incoming.smtpConfig.pass === MASK) incoming.smtpConfig.pass = existing.smtpConfig?.pass || '';
      // Status fields added for display are not settings.
      for (const key of ['hasPasswordConfigured', 'effectiveConfigured', 'effectiveHost', 'effectiveUser']) {
        delete incoming.smtpConfig[key];
      }
    }

    let updated;
    if (isDbReady()) {
      updated = await SiteContent.upsertMain(incoming, DEFAULT_SITE_CONTENT);
    } else {
      const store = readStore();
      store.siteContent = { ...store.siteContent, ...incoming, updatedAt: new Date().toISOString() };
      writeStore(store);
      updated = store.siteContent;
    }

    const kept = new Set(storage.mediaIdsIn(updated));
    await storage.removeUnreferenced(storage.mediaIdsIn(existing).filter((id) => !kept.has(id)));
    return res.json({ content: sanitizePublicContent(updated), message: 'Website content updated' });
  } catch (error) {
    return sendError(res, error, 'Failed to update site content');
  }
});

module.exports = router;
