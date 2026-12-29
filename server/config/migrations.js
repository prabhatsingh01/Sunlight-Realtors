// Additive, run-once schema changes. Each one is applied inside a transaction and recorded,
// so existing databases upgrade themselves on the next server start.
const MIGRATIONS = [
  {
    id: '001_media_features_cms',
    sql: `
      CREATE TABLE IF NOT EXISTS media_files (
        id TEXT PRIMARY KEY,
        original_name TEXT NOT NULL,
        mime_type TEXT NOT NULL,
        size BIGINT NOT NULL,
        visibility TEXT NOT NULL DEFAULT 'public' CHECK (visibility IN ('public', 'private')),
        complete BOOLEAN NOT NULL DEFAULT FALSE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      CREATE TABLE IF NOT EXISTS media_chunks (
        media_id TEXT NOT NULL REFERENCES media_files(id) ON DELETE CASCADE,
        idx INTEGER NOT NULL,
        data BYTEA NOT NULL,
        PRIMARY KEY (media_id, idx)
      );

      ALTER TABLE properties
        ADD COLUMN IF NOT EXISTS videos JSONB NOT NULL DEFAULT '[]'::jsonb,
        ADD COLUMN IF NOT EXISTS floor_plans JSONB NOT NULL DEFAULT '[]'::jsonb,
        ADD COLUMN IF NOT EXISTS price_list JSONB NOT NULL DEFAULT '[]'::jsonb,
        ADD COLUMN IF NOT EXISTS faqs JSONB NOT NULL DEFAULT '[]'::jsonb,
        ADD COLUMN IF NOT EXISTS plot_size DOUBLE PRECISION,
        ADD COLUMN IF NOT EXISTS plot_unit TEXT NOT NULL DEFAULT 'sqyd',
        ADD COLUMN IF NOT EXISTS rera_number TEXT NOT NULL DEFAULT '',
        ADD COLUMN IF NOT EXISTS published BOOLEAN NOT NULL DEFAULT TRUE,
        ADD COLUMN IF NOT EXISTS featured_order INTEGER NOT NULL DEFAULT 0,
        ADD COLUMN IF NOT EXISTS featured_visible BOOLEAN NOT NULL DEFAULT TRUE;

      -- "featured" used to default to TRUE for every listing while the homepage showed the three newest.
      -- Keep exactly those three on the homepage and leave the rest for the admin to choose.
      ALTER TABLE properties ALTER COLUMN featured SET DEFAULT FALSE;
      UPDATE properties SET featured = FALSE;
      UPDATE properties p SET featured = TRUE, featured_order = t.n
        FROM (SELECT id, ROW_NUMBER() OVER (ORDER BY created_at DESC) AS n FROM properties) t
        WHERE p.id = t.id AND t.n <= 3;

      ALTER TABLE site_contents ADD COLUMN IF NOT EXISTS extra JSONB NOT NULL DEFAULT '{}'::jsonb;

      ALTER TABLE enquiries
        ADD COLUMN IF NOT EXISTS visit_date TEXT NOT NULL DEFAULT '',
        ADD COLUMN IF NOT EXISTS visit_mode TEXT NOT NULL DEFAULT '';
    `,
  },
  {
    // Plot size becomes a range (plot_size stays as the minimum, so old listings are unchanged)
    // and listings gain an exact map position chosen by the admin.
    id: '002_plot_range_map_position',
    sql: `
      ALTER TABLE properties
        ADD COLUMN IF NOT EXISTS plot_size_max DOUBLE PRECISION,
        ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION,
        ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION,
        ADD COLUMN IF NOT EXISTS map_address TEXT NOT NULL DEFAULT '';
      CREATE INDEX IF NOT EXISTS idx_properties_published_created ON properties (published, created_at DESC);
    `,
  },
];

const runMigrations = async (pool) => {
  // Most starts have nothing to apply: one query instead of a locked transaction.
  try {
    const done = await pool.query('SELECT id FROM schema_migrations');
    const ids = new Set(done.rows.map((r) => r.id));
    if (MIGRATIONS.every((m) => ids.has(m.id))) return;
  } catch (error) {
    if (error.code !== '42P01') throw error; // 42P01: the table does not exist yet
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    // Several serverless instances may start at once; only one migrates at a time.
    await client.query('SELECT pg_advisory_xact_lock(727274)');
    await client.query(
      'CREATE TABLE IF NOT EXISTS schema_migrations (id TEXT PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW())'
    );
    const applied = new Set((await client.query('SELECT id FROM schema_migrations')).rows.map((r) => r.id));
    for (const migration of MIGRATIONS) {
      if (applied.has(migration.id)) continue;
      await client.query(migration.sql);
      await client.query('INSERT INTO schema_migrations (id) VALUES ($1)', [migration.id]);
      console.log(`[PostgreSQL] Applied migration ${migration.id}`);
    }
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    client.release();
  }
};

module.exports = { runMigrations };
