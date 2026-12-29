const crypto = require('crypto');
const { getPool } = require('../config/db');

const mapEventRow = (row) => {
  if (!row) return null;
  return {
    _id: row.id,
    id: row.id,
    eventType: row.event_type,
    path: row.path,
    propertySlug: row.property_slug,
    propertyTitle: row.property_title,
    referrer: row.referrer,
    userAgent: row.user_agent,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
};

const create = async ({
  eventType,
  path = '/',
  propertySlug = '',
  propertyTitle = '',
  referrer = '',
  userAgent = '',
}) => {
  const pool = getPool();
  const id = crypto.randomUUID();
  const res = await pool.query(
    `INSERT INTO analytics_events (id, event_type, path, property_slug, property_title, referrer, user_agent)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING *`,
    [id, eventType, path, propertySlug, propertyTitle, referrer, userAgent]
  );
  return mapEventRow(res.rows[0]);
};

const countByType = async (eventType) => {
  const pool = getPool();
  const res = await pool.query(
    'SELECT COUNT(*)::int AS total FROM analytics_events WHERE event_type = $1',
    [eventType]
  );
  return res.rows[0]?.total || 0;
};

// All totals in one query.
const countsByType = async () => {
  const res = await getPool().query('SELECT event_type, COUNT(*)::int AS total FROM analytics_events GROUP BY event_type');
  return Object.fromEntries(res.rows.map((r) => [r.event_type, r.total]));
};

const findRecent = async (limit = 15) => {
  const pool = getPool();
  const res = await pool.query(
    'SELECT * FROM analytics_events ORDER BY created_at DESC LIMIT $1',
    [limit]
  );
  return res.rows.map(mapEventRow);
};

module.exports = {
  create,
  countByType,
  countsByType,
  findRecent,
};
