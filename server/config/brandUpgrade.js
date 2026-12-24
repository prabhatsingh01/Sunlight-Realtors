const { DEFAULT_SITE_CONTENT } = require('./seedData');

// Old default values that may still be stored; anything else was set by an admin and is kept.
const LEGACY_BRAND_VALUES = {
  logoUrl: ['/images/sunlight-logo.svg', '/images/sunlight-logo.jpg'],
  topEmail: ['info@sunlightrealtors.in'],
  facebookUrl: ['', 'https://facebook.com'],
  instagramUrl: ['', 'https://instagram.com'],
  youtubeUrl: [undefined],
};

const upgradeBrand = (brand = {}) => {
  const updates = {};
  for (const [field, legacy] of Object.entries(LEGACY_BRAND_VALUES)) {
    if (legacy.includes(brand[field])) updates[field] = DEFAULT_SITE_CONTENT.brand[field];
  }
  return Object.keys(updates).length ? { ...brand, ...updates } : null;
};

const upgradeSmtpConfig = (smtpConfig = {}) =>
  smtpConfig.fromEmail === 'info@sunlightrealtors.in'
    ? { ...smtpConfig, fromEmail: DEFAULT_SITE_CONTENT.brand.topEmail }
    : null;

module.exports = { upgradeBrand, upgradeSmtpConfig };
