const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { DEFAULT_SITE_CONTENT, DEFAULT_PROPERTIES } = require('./seedData');

const STORE_PATH = process.env.VERCEL
  ? path.join('/tmp', '.runtime-fallback.json')
  : path.join(__dirname, '.runtime-fallback.json');

const initStoreData = () => {
  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@sunlightrealtors.in').toLowerCase().trim();
  const adminPassword = process.env.ADMIN_PASSWORD || 'ChangeMe@2026!';
  const adminName = process.env.ADMIN_NAME || 'Sunlight Admin';

  const initialProperties = DEFAULT_PROPERTIES.map((p, idx) => ({
    ...p,
    _id: `prop-${idx + 1}-${crypto.createHash('md5').update(p.slug).digest('hex').slice(0, 8)}`,
    viewsCount: idx === 1 ? 184 : 40 + idx * 11,
    enquiriesCount: idx === 1 ? 9 : 1 + (idx % 4),
    createdAt: new Date(Date.now() - (10 - idx) * 86400000).toISOString(),
    updatedAt: new Date().toISOString(),
  }));

  const initialEvents = [
    {
      _id: `evt-1`,
      eventType: 'page_view',
      path: '/',
      propertySlug: '',
      propertyTitle: '',
      createdAt: new Date(Date.now() - 3600 * 1000 * 5).toISOString(),
    },
    {
      _id: `evt-2`,
      eventType: 'property_view',
      path: '/property/gic-smart-world',
      propertySlug: 'gic-smart-world',
      propertyTitle: 'GIC SMART WORLD',
      createdAt: new Date(Date.now() - 3600 * 1000 * 3).toISOString(),
    },
    {
      _id: `evt-3`,
      eventType: 'whatsapp_click',
      path: '/property/gic-smart-world',
      propertySlug: 'gic-smart-world',
      propertyTitle: 'GIC SMART WORLD',
      createdAt: new Date(Date.now() - 3600 * 1000 * 2).toISOString(),
    },
  ];

  return {
    users: [
      {
        _id: 'admin-local-1',
        name: adminName,
        email: adminEmail,
        passwordHash: bcrypt.hashSync(adminPassword, 10),
        role: 'admin',
        lastLoginAt: null,
      },
    ],
    siteContent: { ...DEFAULT_SITE_CONTENT, updatedAt: new Date().toISOString() },
    properties: initialProperties,
    enquiries: [],
    analyticsEvents: initialEvents,
  };
};

const readStore = () => {
  if (!fs.existsSync(STORE_PATH)) {
    const initial = initStoreData();
    fs.writeFileSync(STORE_PATH, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
  try {
    return JSON.parse(fs.readFileSync(STORE_PATH, 'utf8'));
  } catch {
    const reset = initStoreData();
    fs.writeFileSync(STORE_PATH, JSON.stringify(reset, null, 2), 'utf8');
    return reset;
  }
};

const writeStore = (data) => {
  fs.writeFileSync(STORE_PATH, JSON.stringify(data, null, 2), 'utf8');
};

module.exports = { readStore, writeStore };
