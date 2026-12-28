const crypto = require('crypto');
const { getPool } = require('../config/db');

const { EXTRA_KEYS } = require('../config/contentDefaults');

const mapSiteContentRow = (row) => {
  if (!row) return null;
  return {
    _id: row.id,
    id: row.id,
    key: row.key,
    brand: row.brand || {},
    homeHero: row.home_hero || {},
    pillars: Array.isArray(row.pillars) ? row.pillars : [],
    buildingDreams: row.building_dreams || {},
    whyChooseUs: row.why_choose_us || {},
    feedbackSection: row.feedback_section || {},
    contactPage: row.contact_page || {},
    categories: Array.isArray(row.categories) ? row.categories : [],
    builders: Array.isArray(row.builders) ? row.builders : [],
    footer: row.footer || {},
    smtpConfig: row.smtp_config || {},
    ...(row.extra || {}),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
};

const getMain = async () => {
  const pool = getPool();
  const res = await pool.query('SELECT * FROM site_contents WHERE key = $1 LIMIT 1', ['main']);
  return mapSiteContentRow(res.rows[0]);
};

const createMain = async (content) => {
  const pool = getPool();
  const id = crypto.randomUUID();
  const res = await pool.query(
    `INSERT INTO site_contents (
       id, key, brand, home_hero, pillars, building_dreams, why_choose_us,
       feedback_section, contact_page, categories, builders, footer, smtp_config
     )
     VALUES ($1, $2, $3::jsonb, $4::jsonb, $5::jsonb, $6::jsonb, $7::jsonb, $8::jsonb, $9::jsonb, $10::jsonb, $11::jsonb, $12::jsonb, $13::jsonb)
     RETURNING *`,
    [
      id,
      'main',
      JSON.stringify(content.brand || {}),
      JSON.stringify(content.homeHero || {}),
      JSON.stringify(content.pillars || []),
      JSON.stringify(content.buildingDreams || {}),
      JSON.stringify(content.whyChooseUs || {}),
      JSON.stringify(content.feedbackSection || {}),
      JSON.stringify(content.contactPage || {}),
      JSON.stringify(content.categories || []),
      JSON.stringify(content.builders || []),
      JSON.stringify(content.footer || {}),
      JSON.stringify(content.smtpConfig || {}),
    ]
  );
  return mapSiteContentRow(res.rows[0]);
};

const upsertMain = async (incoming, defaults = {}) => {
  const existing = (await getMain()) || (await createMain(defaults));
  const merged = {
    brand: incoming.brand !== undefined ? incoming.brand : existing.brand,
    homeHero: incoming.homeHero !== undefined ? incoming.homeHero : existing.homeHero,
    pillars: incoming.pillars !== undefined ? incoming.pillars : existing.pillars,
    buildingDreams: incoming.buildingDreams !== undefined ? incoming.buildingDreams : existing.buildingDreams,
    whyChooseUs: incoming.whyChooseUs !== undefined ? incoming.whyChooseUs : existing.whyChooseUs,
    feedbackSection: incoming.feedbackSection !== undefined ? incoming.feedbackSection : existing.feedbackSection,
    contactPage: incoming.contactPage !== undefined ? incoming.contactPage : existing.contactPage,
    categories: incoming.categories !== undefined ? incoming.categories : existing.categories,
    builders: incoming.builders !== undefined ? incoming.builders : existing.builders,
    footer: incoming.footer !== undefined ? incoming.footer : existing.footer,
    smtpConfig: incoming.smtpConfig !== undefined ? incoming.smtpConfig : existing.smtpConfig,
  };

  const pool = getPool();
  const res = await pool.query(
    `UPDATE site_contents
     SET brand = $1::jsonb,
         home_hero = $2::jsonb,
         pillars = $3::jsonb,
         building_dreams = $4::jsonb,
         why_choose_us = $5::jsonb,
         feedback_section = $6::jsonb,
         contact_page = $7::jsonb,
         categories = $8::jsonb,
         builders = $9::jsonb,
         footer = $10::jsonb,
         smtp_config = $11::jsonb,
         extra = $12::jsonb,
         updated_at = NOW()
     WHERE key = 'main'
     RETURNING *`,
    [
      JSON.stringify(merged.brand || {}),
      JSON.stringify(merged.homeHero || {}),
      JSON.stringify(merged.pillars || []),
      JSON.stringify(merged.buildingDreams || {}),
      JSON.stringify(merged.whyChooseUs || {}),
      JSON.stringify(merged.feedbackSection || {}),
      JSON.stringify(merged.contactPage || {}),
      JSON.stringify(merged.categories || []),
      JSON.stringify(merged.builders || []),
      JSON.stringify(merged.footer || {}),
      JSON.stringify(merged.smtpConfig || {}),
      JSON.stringify(
        Object.fromEntries(
          EXTRA_KEYS.map((key) => [key, incoming[key] !== undefined ? incoming[key] : existing[key]]).filter(
            ([, value]) => value !== undefined
          )
        )
      ),
    ]
  );
  return mapSiteContentRow(res.rows[0]);
};

module.exports = {
  getMain,
  createMain,
  upsertMain,
};
