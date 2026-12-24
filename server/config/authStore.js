// Short-lived OTP and password reset codes, kept in PostgreSQL (or the local fallback file).
// Only hashes are stored.
const { getPool, isDbReady } = require('./db');
const { readStore, writeStore } = require('./localFallback');

const RESEND_WAIT_SECONDS = 60;
const MAX_ATTEMPTS = 5;

// Saves a new code unless one was issued moments ago. Returns false in that case.
const issueCode = async (userId, purpose, codeHash, ttlMinutes) => {
  if (isDbReady()) {
    const res = await getPool().query(
      `INSERT INTO auth_codes (user_id, purpose, code_hash, expires_at)
       VALUES ($1, $2, $3, NOW() + make_interval(mins => $4))
       ON CONFLICT (user_id, purpose) DO UPDATE
         SET code_hash = EXCLUDED.code_hash, expires_at = EXCLUDED.expires_at, attempts = 0, created_at = NOW()
         WHERE auth_codes.created_at < NOW() - make_interval(secs => $5)
       RETURNING user_id`,
      [userId, purpose, codeHash, ttlMinutes, RESEND_WAIT_SECONDS]
    );
    return res.rowCount > 0;
  }
  const store = readStore();
  store.authCodes = store.authCodes || {};
  const key = `${userId}:${purpose}`;
  const existing = store.authCodes[key];
  if (existing && Date.now() - existing.createdAt < RESEND_WAIT_SECONDS * 1000) return false;
  store.authCodes[key] = { codeHash, createdAt: Date.now(), expiresAt: Date.now() + ttlMinutes * 60000, attempts: 0 };
  writeStore(store);
  return true;
};

const removeCode = async (userId, purpose) => {
  if (isDbReady()) {
    await getPool().query('DELETE FROM auth_codes WHERE user_id = $1 AND purpose = $2', [userId, purpose]);
    return;
  }
  const store = readStore();
  if (store.authCodes) delete store.authCodes[`${userId}:${purpose}`];
  writeStore(store);
};

// Checks an OTP, counting the attempt. A correct code is deleted so it works only once.
const useOtp = async (userId, codeHash) => {
  if (isDbReady()) {
    const res = await getPool().query(
      `UPDATE auth_codes SET attempts = attempts + 1
       WHERE user_id = $1 AND purpose = 'otp' AND expires_at > NOW() AND attempts < $2
       RETURNING code_hash`,
      [userId, MAX_ATTEMPTS]
    );
    if (res.rows[0]?.code_hash !== codeHash) return false;
    const used = await getPool().query(
      `DELETE FROM auth_codes WHERE user_id = $1 AND purpose = 'otp' AND code_hash = $2`,
      [userId, codeHash]
    );
    return used.rowCount > 0;
  }
  const store = readStore();
  const entry = store.authCodes?.[`${userId}:otp`];
  if (!entry || entry.expiresAt < Date.now() || entry.attempts >= MAX_ATTEMPTS) return false;
  entry.attempts += 1;
  const ok = entry.codeHash === codeHash;
  if (ok) delete store.authCodes[`${userId}:otp`];
  writeStore(store);
  return ok;
};

// Consumes a reset token and returns its user id, or null if unknown or expired.
const useResetToken = async (codeHash) => {
  if (isDbReady()) {
    const res = await getPool().query(
      `DELETE FROM auth_codes WHERE purpose = 'reset' AND code_hash = $1 AND expires_at > NOW()
       RETURNING user_id`,
      [codeHash]
    );
    return res.rows[0]?.user_id || null;
  }
  const store = readStore();
  const match = Object.entries(store.authCodes || {}).find(
    ([key, e]) => key.endsWith(':reset') && e.codeHash === codeHash && e.expiresAt > Date.now()
  );
  if (!match) return null;
  delete store.authCodes[match[0]];
  writeStore(store);
  return match[0].slice(0, -':reset'.length);
};

module.exports = { issueCode, removeCode, useOtp, useResetToken };
