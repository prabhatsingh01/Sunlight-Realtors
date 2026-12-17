const crypto = require('crypto');
const { getPool } = require('../config/db');

const mapEnquiryRow = (row) => {
  if (!row) return null;
  return {
    _id: row.id,
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    mobileNumber: row.mobile_number,
    message: row.message,
    sourcePage: row.source_page,
    propertyId: row.property_id,
    propertyTitle: row.property_title,
    status: row.status,
    replies: Array.isArray(row.replies) ? row.replies : [],
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
};

const create = async (payload) => {
  const pool = getPool();
  const id = crypto.randomUUID();
  const res = await pool.query(
    `INSERT INTO enquiries (
       id, full_name, email, mobile_number, message, source_page, property_id, property_title, status, replies
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::jsonb)
     RETURNING *`,
    [
      id,
      payload.fullName,
      payload.email,
      payload.mobileNumber,
      payload.message || '',
      payload.sourcePage || 'Contact Us',
      payload.propertyId || null,
      payload.propertyTitle || '',
      payload.status || 'new',
      JSON.stringify(payload.replies || []),
    ]
  );
  return mapEnquiryRow(res.rows[0]);
};

const findAll = async () => {
  const pool = getPool();
  const res = await pool.query('SELECT * FROM enquiries ORDER BY created_at DESC');
  return res.rows.map(mapEnquiryRow);
};

const findById = async (id) => {
  const pool = getPool();
  const res = await pool.query('SELECT * FROM enquiries WHERE id = $1 LIMIT 1', [id]);
  return mapEnquiryRow(res.rows[0]);
};

const addReply = async (id, replyRecord) => {
  const pool = getPool();
  const existing = await findById(id);
  if (!existing) return null;

  const updatedReplies = [...existing.replies, replyRecord];
  const res = await pool.query(
    `UPDATE enquiries
     SET replies = $1::jsonb, status = 'replied', updated_at = NOW()
     WHERE id = $2
     RETURNING *`,
    [JSON.stringify(updatedReplies), id]
  );
  return mapEnquiryRow(res.rows[0]);
};

const updateStatus = async (id, status) => {
  const pool = getPool();
  const res = await pool.query(
    `UPDATE enquiries
     SET status = $1, updated_at = NOW()
     WHERE id = $2
     RETURNING *`,
    [status, id]
  );
  return mapEnquiryRow(res.rows[0]);
};

const count = async (status = null) => {
  const pool = getPool();
  if (status) {
    const res = await pool.query('SELECT COUNT(*)::int AS total FROM enquiries WHERE status = $1', [status]);
    return res.rows[0]?.total || 0;
  }
  const res = await pool.query('SELECT COUNT(*)::int AS total FROM enquiries');
  return res.rows[0]?.total || 0;
};

module.exports = {
  create,
  findAll,
  findById,
  addReply,
  updateStatus,
  count,
};
