const { Pool } = require('pg');
const { initSchema } = require('./schema');
const { runMigrations } = require('./migrations');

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
    return { connected: true, host: dbMeta.host, name: dbMeta.database };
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
      max: 5,
      idleTimeoutMillis: 30000,
      // A sleeping serverless database can take several seconds to wake.
      connectionTimeoutMillis: 10000,
    });
    // Only an idle connection was lost; the pool replaces it by itself.
    pool.on('error', (err) => console.error('[PostgreSQL] Pool error:', err.message));

    const schemaCheck = await pool.query(
      "SELECT to_regclass('public.properties') AS props_tbl, to_regclass('public.analytics_events') AS events_tbl, to_regclass('public.auth_codes') AS codes_tbl"
    );
    const hasSchema = Boolean(schemaCheck.rows[0]?.props_tbl && schemaCheck.rows[0]?.events_tbl && schemaCheck.rows[0]?.codes_tbl);
    if (!hasSchema) {
      await initSchema(pool);
    }
    await runMigrations(pool);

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
