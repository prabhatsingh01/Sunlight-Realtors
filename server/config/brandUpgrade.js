const { DEFAULT_SITE_CONTENT } = require('./seedData');

// Old default values that may still be stored; anything else was set by an admin and is kept.
const LEGACY_BRAND_VALUES = {
  logoUrl: ['/images/sunlight-logo.svg', '/images/sunlight-logo.jpg'],
  topEmail: ['info@sunlightrealtors.in'],
  facebookUrl: ['', 'https://facebook.com'],
  instagramUrl: ['', 'https://instagram.com'],
  youtubeUrl: [undefined],
  topPhone: ['+91- 909 6069 560', '+91 909 6069 560'],
  whatsappNumber: ['919096069560'],
  // it became the main number, so it is no longer listed twice
  secondaryPhone: ['+91 821 0025 303'],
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
