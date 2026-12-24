const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { getPool } = require('../config/db');

const mapUserRow = (row, includePassword = false) => {
  if (!row) return null;
  const user = {
    _id: row.id,
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    lastLoginAt: row.last_login_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
  if (includePassword) {
    user.password = row.password;
  }
  return user;
};

const findByEmail = async (email, includePassword = false) => {
  const pool = getPool();
  const normalized = String(email || '').toLowerCase().trim();
  const res = await pool.query('SELECT * FROM users WHERE email = $1 LIMIT 1', [normalized]);
  return mapUserRow(res.rows[0], includePassword);
};

const findById = async (id, includePassword = false) => {
  const pool = getPool();
  const res = await pool.query('SELECT * FROM users WHERE id = $1 LIMIT 1', [id]);
  return mapUserRow(res.rows[0], includePassword);
};

const create = async ({ name, email, password, role = 'admin' }) => {
  const pool = getPool();
  const id = crypto.randomUUID();
  const normalizedEmail = String(email || '').toLowerCase().trim();
  const salt = await bcrypt.genSalt(12);
  const hashedPassword = await bcrypt.hash(password, salt);

  const res = await pool.query(
    `INSERT INTO users (id, name, email, password, role)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [id, String(name || '').trim(), normalizedEmail, hashedPassword, role]
  );
  return mapUserRow(res.rows[0]);
};

const updateLastLogin = async (id) => {
  const pool = getPool();
  const res = await pool.query(
    `UPDATE users
     SET last_login_at = NOW(), updated_at = NOW()
     WHERE id = $1
     RETURNING *`,
    [id]
  );
  return mapUserRow(res.rows[0]);
};

const updatePassword = async (id, newPassword) => {
  const pool = getPool();
  const salt = await bcrypt.genSalt(12);
  const hashedPassword = await bcrypt.hash(newPassword, salt);
  const res = await pool.query(
    `UPDATE users
     SET password = $1, updated_at = NOW()
     WHERE id = $2
     RETURNING *`,
    [hashedPassword, id]
  );
  return mapUserRow(res.rows[0]);
};

const updateEmail = async (id, email) => {
  await getPool().query('UPDATE users SET email = $1, updated_at = NOW() WHERE id = $2', [email, id]);
};

const comparePassword = async (candidatePassword, hashedPassword) => {
  return bcrypt.compare(candidatePassword, hashedPassword);
};

module.exports = {
  findByEmail,
  findById,
  create,
  updateLastLogin,
  updatePassword,
  updateEmail,
  comparePassword,
};
