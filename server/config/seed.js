const { getPool } = require('./db');
const User = require('../models/User');
const Property = require('../models/Property');
const SiteContent = require('../models/SiteContent');
const { DEFAULT_SITE_CONTENT, DEFAULT_PROPERTIES } = require('./seedData');
const { upgradeBrand, upgradeSmtpConfig } = require('./brandUpgrade');
const { ADMIN_EMAIL, INITIAL_ADMIN_PASSWORD, LEGACY_ADMIN_EMAIL } = require('./adminAccount');

// Creates the admin login, or moves the old default account over to it (once).
const ensureAdminAccount = async () => {
  if (await User.findByEmail(ADMIN_EMAIL)) return;
  const legacy = await User.findByEmail(LEGACY_ADMIN_EMAIL);
  if (legacy) {
    await User.updateEmail(legacy.id, ADMIN_EMAIL);
    await User.updatePassword(legacy.id, INITIAL_ADMIN_PASSWORD);
  } else {
    await User.create({
      name: process.env.ADMIN_NAME || 'Sunlight Admin',
      email: ADMIN_EMAIL,
      password: INITIAL_ADMIN_PASSWORD,
      role: 'admin',
    });
  }
  console.log(`[Seed] Admin login is now ${ADMIN_EMAIL}`);
};

const OLD_WHATSAPP = '919096069560';

// Listings saved with the old number move to the new one.
const upgradeWhatsappNumbers = async (pool) => {
  const number = DEFAULT_SITE_CONTENT.brand.whatsappNumber;
  await pool.query(`ALTER TABLE properties ALTER COLUMN whatsapp_number SET DEFAULT '${number}'`);
  await pool.query('UPDATE properties SET whatsapp_number = $1 WHERE whatsapp_number = $2', [number, OLD_WHATSAPP]);
};

const ensureDatabaseSeeded = async () => {
  const pool = getPool();
  if (pool) {
    const checkRes = await pool.query(`
      SELECT
        (SELECT COUNT(*)::int FROM users WHERE email = $1) AS admin_count,
        (SELECT COUNT(*)::int FROM properties) AS prop_count,
        (SELECT COUNT(*)::int FROM site_contents WHERE key = 'main') AS content_count,
        (SELECT brand FROM site_contents WHERE key = 'main' LIMIT 1) AS brand,
        (SELECT smtp_config FROM site_contents WHERE key = 'main' LIMIT 1) AS smtp_config,
        (SELECT COUNT(*)::int FROM properties WHERE whatsapp_number = $2) AS old_whatsapp_count
    `, [ADMIN_EMAIL, OLD_WHATSAPP]);
    const stats = checkRes.rows[0] || {};
    if (
      !stats.old_whatsapp_count &&
      stats.admin_count > 0 &&
      stats.prop_count > 0 &&
      stats.content_count > 0 &&
      !upgradeBrand(stats.brand || {}) &&
      !upgradeSmtpConfig(stats.smtp_config || {})
    ) {
      return;
    }
  }

  await ensureAdminAccount();
  if (pool) await upgradeWhatsappNumbers(pool);

  const existingContent = await SiteContent.getMain();
  if (!existingContent) {
    await SiteContent.createMain(DEFAULT_SITE_CONTENT);
    console.log('[Seed] Default SiteContent seeded into PostgreSQL');
  } else {
    const brand = upgradeBrand(existingContent.brand);
    const smtpConfig = upgradeSmtpConfig(existingContent.smtpConfig);
    if (brand || smtpConfig) {
      await SiteContent.upsertMain({ ...(brand && { brand }), ...(smtpConfig && { smtpConfig }) });
      console.log('[Seed] Updated SiteContent brand logo and contact details');
    }
  }

  const propCount = await Property.count();
  if (propCount === 0) {
    // The homepage starts with the three newest; the admin chooses from then on.
    const total = DEFAULT_PROPERTIES.length;
    await Property.insertMany(
      DEFAULT_PROPERTIES.map((p, i) => ({ ...p, featured: i >= total - 3, featuredOrder: i >= total - 3 ? total - i : 0 }))
    );
    console.log(`[Seed] Seeded ${DEFAULT_PROPERTIES.length} Sunlight Realtors properties into PostgreSQL`);
  }
};

module.exports = { ensureDatabaseSeeded };
