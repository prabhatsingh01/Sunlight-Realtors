const { getPool } = require('./db');
const User = require('../models/User');
const Property = require('../models/Property');
const SiteContent = require('../models/SiteContent');
const { DEFAULT_SITE_CONTENT, DEFAULT_PROPERTIES } = require('./seedData');

const ensureDatabaseSeeded = async () => {
  const pool = getPool();
  if (pool) {
    const checkRes = await pool.query(`
      SELECT
        (SELECT COUNT(*)::int FROM users) AS user_count,
        (SELECT COUNT(*)::int FROM properties) AS prop_count,
        (SELECT COUNT(*)::int FROM site_contents WHERE key = 'main') AS content_count,
        (SELECT brand->>'logoUrl' FROM site_contents WHERE key = 'main' LIMIT 1) AS logo_url
    `);
    const stats = checkRes.rows[0] || {};
    if (
      stats.user_count > 0 &&
      stats.prop_count > 0 &&
      stats.content_count > 0 &&
      stats.logo_url !== '/images/sunlight-logo.svg'
    ) {
      return;
    }
  }

  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@sunlightrealtors.in').toLowerCase().trim();
  const adminPassword = process.env.ADMIN_PASSWORD || 'ChangeMe@2026!';
  const adminName = process.env.ADMIN_NAME || 'Sunlight Admin';

  const existingAdmin = await User.findByEmail(adminEmail);
  if (!existingAdmin) {
    await User.create({
      name: adminName,
      email: adminEmail,
      password: adminPassword,
      role: 'admin',
    });
    console.log(`[Seed] Default admin created for ${adminEmail}`);
  }

  const existingContent = await SiteContent.getMain();
  if (!existingContent) {
    await SiteContent.createMain(DEFAULT_SITE_CONTENT);
    console.log('[Seed] Default SiteContent seeded into PostgreSQL');
  } else if (existingContent.brand?.logoUrl === '/images/sunlight-logo.svg') {
    await SiteContent.upsertMain({
      brand: {
        ...existingContent.brand,
        logoUrl: DEFAULT_SITE_CONTENT.brand.logoUrl,
      },
    });
    console.log('[Seed] Updated SiteContent brand logo to new logo asset');
  }

  const propCount = await Property.count();
  if (propCount === 0) {
    await Property.insertMany(DEFAULT_PROPERTIES);
    console.log(`[Seed] Seeded ${DEFAULT_PROPERTIES.length} Sunlight Realtors properties into PostgreSQL`);
  }
};

module.exports = { ensureDatabaseSeeded };
