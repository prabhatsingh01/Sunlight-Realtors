const { Pool } = require('pg');
const { initSchema } = require('./schema');

let pool = null;
let dbConnected = false;
let lastDbError = null;
let dbMeta = { host: null, database: null, isCloud: false };

const getConnectionString = () => {
  const raw = process.env.DATABASE_URL || process.env.POSTGRES_URI || '';
  return raw.trim().replace(/^['"]|['"]$/g, '');
};

const isConfigured = () => {
  const uri = getConnectionString();
  return Boolean(
    uri &&
      !uri.includes('<username>') &&
      !uri.includes('<password>') &&
      !uri.includes('<host>')
  );
};

const parseConnectionMeta = (uri) => {
  try {
    const parsed = new URL(uri);
    const host = parsed.hostname || null;
    const database = (parsed.pathname || '').replace(/^\//, '') || null;
    const isLocal = host === 'localhost' || host === '127.0.0.1' || host === '::1';
    return { host, database, isCloud: Boolean(host && !isLocal) };
  } catch {
    return { host: null, database: null, isCloud: false };
  }
};

const resolveSslOption = (uri, meta) => {
  if (process.env.PG_SSL === 'false') return false;
  if (process.env.PG_SSL === 'true') return { rejectUnauthorized: false };
  if (uri.includes('sslmode=require') || meta.isCloud) {
    return { rejectUnauthorized: false };
  }
  return false;
};

const connectDB = async () => {
  const uri = getConnectionString();

  if (!isConfigured()) {
    dbConnected = false;
    lastDbError = 'DATABASE_URL is not configured in environment variables';
    console.warn(
      '[PostgreSQL] DATABASE_URL is not configured with real PostgreSQL credentials yet. Running with live API + fallback JSON store until DATABASE_URL is set in server/.env.'
    );
    return { connected: false, reason: 'DATABASE_URL placeholder not configured' };
  }

  if (pool && dbConnected) {
    try {
      await pool.query('SELECT 1');
      return { connected: true, host: dbMeta.host, name: dbMeta.database };
    } catch {
      dbConnected = false;
    }
  }

  const meta = parseConnectionMeta(uri);
  const ssl = resolveSslOption(uri, meta);

  try {
    if (pool) {
      await pool.end().catch(() => {});
    }
    pool = new Pool({
      connectionString: uri,
      ssl,
      connectionTimeoutMillis: 8000,
    });
    pool.on('error', (err) => {
      console.error('[PostgreSQL] Pool error:', err.message);
      dbConnected = false;
    });

    await pool.query('SELECT 1');
    await initSchema(pool);

    dbConnected = true;
    lastDbError = null;
    dbMeta = meta;
    console.log(`[PostgreSQL] Connected: ${meta.host} (${meta.database})`);
    return {
      connected: true,
      host: meta.host,
      name: meta.database,
    };
  } catch (error) {
    dbConnected = false;
    lastDbError = error.message;
    console.error(`[PostgreSQL] Connection error: ${error.message}`);
    return { connected: false, reason: error.message };
  }
};

const getPool = () => pool;
const isDbReady = () => Boolean(pool && dbConnected);

const getDbStatus = () => {
  return {
    provider: 'postgresql',
    status: dbConnected ? 'connected' : 'disconnected',
    connected: dbConnected,
    host: dbMeta.host,
    database: dbMeta.database,
    isCloud: dbMeta.isCloud,
    configured: isConfigured(),
    error: lastDbError,
  };
};

module.exports = { connectDB, getDbStatus, getPool, isDbReady };
