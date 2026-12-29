const crypto = require('crypto');
const { getPool } = require('../config/db');

const mapPropertyRow = (row) => {
  if (!row) return null;
  return {
    _id: row.id,
    id: row.id,
    title: row.title,
    slug: row.slug,
    category: row.category,
    builder: row.builder,
    priceDisplay: row.price_display,
    priceNumericLakhs: Number(row.price_numeric_lakhs || 0),
    location: row.location,
    bedrooms: row.bedrooms,
    bathrooms: row.bathrooms,
    parking: row.parking,
    configuration: row.configuration,
    status: row.status,
    unitDetails: row.unit_details,
    publishedDate: row.published_date,
    agentEmail: row.agent_email,
    whatsappNumber: row.whatsapp_number,
    featured: Boolean(row.featured),
    coverImage: row.cover_image,
    heroBannerImage: row.hero_banner_image,
    galleryImages: Array.isArray(row.gallery_images) ? row.gallery_images : [],
    videoWalkthroughUrl: row.video_walkthrough_url,
    floorPlanPreviewImage: row.floor_plan_preview_image,
    floorPlanBrochureUrl: row.floor_plan_brochure_url,
    overviewTitle: row.overview_title,
    overviewImage: row.overview_image,
    overviewPoints: Array.isArray(row.overview_points) ? row.overview_points : [],
    conceptTagline: row.concept_tagline,
    conceptTitle: row.concept_title,
    conceptDescription: row.concept_description,
    conceptImage: row.concept_image,
    highlightsTitle: row.highlights_title,
    highlightsImage: row.highlights_image,
    highlights: Array.isArray(row.highlights) ? row.highlights : [],
    locationTitle: row.location_title,
    mapEmbedUrl: row.map_embed_url,
    locationAdvantages: Array.isArray(row.location_advantages) ? row.location_advantages : [],
    developmentTitle: row.development_title,
    developmentImage: row.development_image,
    developmentDetails: Array.isArray(row.development_details) ? row.development_details : [],
    amenitiesTitle: row.amenities_title,
    amenitiesImage: row.amenities_image,
    amenities: Array.isArray(row.amenities) ? row.amenities : [],
    seoTitle: row.seo_title,
    seoDescription: row.seo_description,
    viewsCount: Number(row.views_count || 0),
    enquiriesCount: Number(row.enquiries_count || 0),
    videos: Array.isArray(row.videos) ? row.videos : [],
    floorPlans: Array.isArray(row.floor_plans) ? row.floor_plans : [],
    priceList: Array.isArray(row.price_list) ? row.price_list : [],
    faqs: Array.isArray(row.faqs) ? row.faqs : [],
    plotSize: row.plot_size === null || row.plot_size === undefined ? null : Number(row.plot_size),
    plotSizeMax: row.plot_size_max === null || row.plot_size_max === undefined ? null : Number(row.plot_size_max),
    plotUnit: row.plot_unit,
    latitude: row.latitude === null || row.latitude === undefined ? null : Number(row.latitude),
    longitude: row.longitude === null || row.longitude === undefined ? null : Number(row.longitude),
    mapAddress: row.map_address || '',
    reraNumber: row.rera_number,
    published: row.published !== false,
    featuredOrder: Number(row.featured_order || 0),
    featuredVisible: row.featured_visible !== false,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
};

// What listing cards and filters need. Full records are far larger and only one page wants them.
const CARD_FIELDS = [
  '_id', 'id', 'title', 'slug', 'category', 'builder', 'priceDisplay', 'priceNumericLakhs', 'location',
  'bedrooms', 'bathrooms', 'parking', 'configuration', 'status', 'publishedDate', 'agentEmail', 'featured',
  'featuredOrder', 'featuredVisible', 'coverImage', 'galleryImages', 'plotSize', 'plotSizeMax', 'plotUnit',
  'published', 'createdAt',
];
const CARD_COLUMNS = `id, title, slug, category, builder, price_display, price_numeric_lakhs, location,
  bedrooms, bathrooms, parking, configuration, status, published_date, agent_email, featured, featured_order,
  featured_visible, cover_image, plot_size, plot_size_max, plot_unit, published, created_at,
  CASE WHEN jsonb_array_length(gallery_images) > 0 THEN jsonb_build_array(gallery_images->0)
       ELSE '[]'::jsonb END AS gallery_images`;
const toCard = (property) =>
  Object.fromEntries(CARD_FIELDS.map((key) => [key, key === 'galleryImages' ? (property[key] || []).slice(0, 1) : property[key]]));

// Maps camelCase request fields to snake_case DB columns and JSONB flags
const FIELD_COLUMNS = {
  title: { col: 'title' },
  slug: { col: 'slug' },
  category: { col: 'category' },
  builder: { col: 'builder' },
  priceDisplay: { col: 'price_display' },
  priceNumericLakhs: { col: 'price_numeric_lakhs' },
  location: { col: 'location' },
  bedrooms: { col: 'bedrooms' },
  bathrooms: { col: 'bathrooms' },
  parking: { col: 'parking' },
  configuration: { col: 'configuration' },
  status: { col: 'status' },
  unitDetails: { col: 'unit_details' },
  publishedDate: { col: 'published_date' },
  agentEmail: { col: 'agent_email' },
  whatsappNumber: { col: 'whatsapp_number' },
  featured: { col: 'featured' },
  coverImage: { col: 'cover_image' },
  heroBannerImage: { col: 'hero_banner_image' },
  galleryImages: { col: 'gallery_images', json: true },
  videoWalkthroughUrl: { col: 'video_walkthrough_url' },
  floorPlanPreviewImage: { col: 'floor_plan_preview_image' },
  floorPlanBrochureUrl: { col: 'floor_plan_brochure_url' },
  overviewTitle: { col: 'overview_title' },
  overviewImage: { col: 'overview_image' },
  overviewPoints: { col: 'overview_points', json: true },
  conceptTagline: { col: 'concept_tagline' },
  conceptTitle: { col: 'concept_title' },
  conceptDescription: { col: 'concept_description' },
  conceptImage: { col: 'concept_image' },
  highlightsTitle: { col: 'highlights_title' },
  highlightsImage: { col: 'highlights_image' },
  highlights: { col: 'highlights', json: true },
  locationTitle: { col: 'location_title' },
  mapEmbedUrl: { col: 'map_embed_url' },
  locationAdvantages: { col: 'location_advantages', json: true },
  developmentTitle: { col: 'development_title' },
  developmentImage: { col: 'development_image' },
  developmentDetails: { col: 'development_details', json: true },
  amenitiesTitle: { col: 'amenities_title' },
  amenitiesImage: { col: 'amenities_image' },
  amenities: { col: 'amenities', json: true },
  seoTitle: { col: 'seo_title' },
  seoDescription: { col: 'seo_description' },
  viewsCount: { col: 'views_count' },
  enquiriesCount: { col: 'enquiries_count' },
  videos: { col: 'videos', json: true },
  floorPlans: { col: 'floor_plans', json: true },
  priceList: { col: 'price_list', json: true },
  faqs: { col: 'faqs', json: true },
  plotSize: { col: 'plot_size' },
  plotSizeMax: { col: 'plot_size_max' },
  plotUnit: { col: 'plot_unit' },
  latitude: { col: 'latitude' },
  longitude: { col: 'longitude' },
  mapAddress: { col: 'map_address' },
  reraNumber: { col: 'rera_number' },
  published: { col: 'published' },
  featuredOrder: { col: 'featured_order' },
  featuredVisible: { col: 'featured_visible' },
};

const normalizeValue = (key, value, isJson) => {
  if (isJson) {
    return JSON.stringify(Array.isArray(value) ? value : []);
  }
  if (key === 'slug') return String(value || '').toLowerCase().trim();
  if (key === 'priceNumericLakhs') return Number(value || 0);
  if (key === 'featured' || key === 'published' || key === 'featuredVisible') return Boolean(value);
  if (['plotSize', 'plotSizeMax', 'latitude', 'longitude'].includes(key)) {
    return value === null || value === '' ? null : Number(value);
  }
  if (key === 'featuredOrder') return Number(value || 0);
  if (key === 'viewsCount' || key === 'enquiriesCount') return Number(value || 0);
  return value === undefined || value === null ? '' : String(value).trim();
};

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const buildWhereClause = (query = {}) => {
  const conditions = [];
  const params = [];

  const addParam = (val) => {
    params.push(val);
    return `$${params.length}`;
  };

  if (query.search) {
    const p = addParam(`%${String(query.search).trim()}%`);
    conditions.push(
      `(title ILIKE ${p} OR location ILIKE ${p} OR builder ILIKE ${p} OR category ILIKE ${p} OR configuration ILIKE ${p})`
    );
  }

  if (query.category && query.category !== 'All') {
    const cleanCat = String(query.category).replace(/s$/i, '');
    const pExact = addParam(`^${escapeRegex(cleanCat)}s?$`);
    conditions.push(`category ~* ${pExact}`);
  }

  if (query.status && query.status !== 'All') {
    const p = addParam(String(query.status).trim());
    conditions.push(`LOWER(status) = LOWER(${p})`);
  }

  if (query.builder && query.builder !== 'All') {
    const p = addParam(`%${String(query.builder).trim()}%`);
    conditions.push(`builder ILIKE ${p}`);
  }

  if (query.bedrooms && query.bedrooms !== 'All') {
    const pEq = addParam(String(query.bedrooms));
    const pCfg = addParam(`%${String(query.bedrooms)}BHK%`);
    conditions.push(`(bedrooms = ${pEq} OR configuration ILIKE ${pCfg})`);
  }

  if (query.minPrice) {
    const min = Number(query.minPrice);
    if (!Number.isNaN(min)) {
      const p = addParam(min);
      conditions.push(`price_numeric_lakhs >= ${p}`);
    }
  }

  if (query.maxPrice) {
    const max = Number(query.maxPrice);
    if (!Number.isNaN(max)) {
      const p = addParam(max);
      conditions.push(`price_numeric_lakhs <= ${p}`);
    }
  }

  if (query.featured === 'true') {
    conditions.push('featured = TRUE AND featured_visible = TRUE');
  }

  if (!query.includeUnpublished) {
    conditions.push('published = TRUE');
  }

  return {
    whereSql: conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '',
    params,
  };
};

const findPaginated = async (query = {}) => {
  const pool = getPool();
  const { sort, page = 1, limit = 50 } = query;
  const { whereSql, params } = buildWhereClause(query);

  let orderBy = 'ORDER BY created_at DESC';
  if (query.featured === 'true') orderBy = 'ORDER BY featured_order ASC';
  if (sort === 'price_asc') orderBy = 'ORDER BY price_numeric_lakhs ASC';
  else if (sort === 'price_desc') orderBy = 'ORDER BY price_numeric_lakhs DESC';
  else if (sort === 'popular') orderBy = 'ORDER BY views_count DESC';

  const pageNum = Math.max(1, Number(page));
  const limitNum = Math.min(100, Math.max(1, Number(limit)));
  const offset = (pageNum - 1) * limitNum;

  const card = query.view === 'card';
  const dataParams = [...params, limitNum, offset];
  const limitIdx = params.length + 1;
  const offsetIdx = params.length + 2;

  const [countRes, rowsRes] = await Promise.all([
    pool.query(`SELECT COUNT(*)::int AS total FROM properties ${whereSql}`, params),
    pool.query(
      `SELECT ${card ? CARD_COLUMNS : '*'} FROM properties ${whereSql} ${orderBy} LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
      dataParams
    ),
  ]);
  const total = countRes.rows[0]?.total || 0;
  const rows = rowsRes.rows.map(mapPropertyRow);

  return {
    properties: card ? rows.map(toCard) : rows,
    total,
    page: pageNum,
    totalPages: Math.ceil(total / limitNum),
  };
};

const findBySlugOrId = async (slugOrId) => {
  const pool = getPool();
  const res = await pool.query(
    'SELECT * FROM properties WHERE slug = $1 OR id = $1 LIMIT 1',
    [String(slugOrId || '').trim()]
  );
  return mapPropertyRow(res.rows[0]);
};

const findBySlug = async (slug) => {
  const pool = getPool();
  const res = await pool.query('SELECT * FROM properties WHERE slug = $1 LIMIT 1', [
    String(slug || '').toLowerCase().trim(),
  ]);
  return mapPropertyRow(res.rows[0]);
};

const findRelated = async (excludeId, limit = 3) => {
  const pool = getPool();
  const res = await pool.query(
    `SELECT ${CARD_COLUMNS} FROM properties
     WHERE id <> $1 AND published = TRUE
     ORDER BY featured DESC, featured_order ASC, created_at DESC
     LIMIT $2`,
    [excludeId, limit]
  );
  return res.rows.map((row) => toCard(mapPropertyRow(row)));
};

const create = async (payload) => {
  const pool = getPool();
  const id = payload.id || payload._id || crypto.randomUUID();
  const columns = ['id'];
  const values = [id];
  const placeholders = ['$1'];

  Object.entries(FIELD_COLUMNS).forEach(([key, meta]) => {
    if (payload[key] !== undefined) {
      columns.push(meta.col);
      values.push(normalizeValue(key, payload[key], meta.json));
      placeholders.push(`$${values.length}${meta.json ? '::jsonb' : ''}`);
    }
  });

  const res = await pool.query(
    `INSERT INTO properties (${columns.join(', ')})
     VALUES (${placeholders.join(', ')})
     RETURNING *`,
    values
  );
  return mapPropertyRow(res.rows[0]);
};

const insertMany = async (items) => {
  const created = [];
  for (const item of items) {
    created.push(await create(item));
  }
  return created;
};

const updateById = async (id, updates) => {
  const pool = getPool();
  const sets = [];
  const values = [];

  Object.entries(FIELD_COLUMNS).forEach(([key, meta]) => {
    if (updates[key] !== undefined) {
      values.push(normalizeValue(key, updates[key], meta.json));
      sets.push(`${meta.col} = $${values.length}${meta.json ? '::jsonb' : ''}`);
    }
  });

  if (sets.length === 0) {
    const existing = await findBySlugOrId(id);
    return existing;
  }

  sets.push('updated_at = NOW()');
  values.push(id);

  const res = await pool.query(
    `UPDATE properties
     SET ${sets.join(', ')}
     WHERE id = $${values.length} OR slug = $${values.length}
     RETURNING *`,
    values
  );
  return mapPropertyRow(res.rows[0]);
};

const deleteById = async (id) => {
  const pool = getPool();
  const res = await pool.query(
    'DELETE FROM properties WHERE id = $1 OR slug = $1 RETURNING *',
    [id]
  );
  return mapPropertyRow(res.rows[0]);
};

// Replaces the whole featured selection at once, in the given order.
const setFeatured = async (items) => {
  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    await client.query('UPDATE properties SET featured = FALSE, featured_order = 0, featured_visible = TRUE');
    for (const [index, item] of items.entries()) {
      const res = await client.query(
        'UPDATE properties SET featured = TRUE, featured_order = $1, featured_visible = $2 WHERE id = $3',
        [index + 1, item.visible, item.id]
      );
      if (!res.rowCount) throw Object.assign(new Error('A selected project no longer exists'), { status: 400 });
    }
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    client.release();
  }
};

const count = async () => {
  const pool = getPool();
  const res = await pool.query('SELECT COUNT(*)::int AS total FROM properties');
  return res.rows[0]?.total || 0;
};

const incrementViewsBySlug = async (slug) => {
  const pool = getPool();
  await pool.query(
    // updated_at is left alone: a visit is not an edit (the sitemap reports it as one).
    'UPDATE properties SET views_count = views_count + 1 WHERE slug = $1',
    [slug]
  );
};

const incrementEnquiriesById = async (id) => {
  const pool = getPool();
  await pool.query(
    'UPDATE properties SET enquiries_count = enquiries_count + 1, updated_at = NOW() WHERE id = $1',
    [id]
  );
};

const findTop = async (limit = 5) => {
  const pool = getPool();
  const res = await pool.query(
    `SELECT id, title, slug, category, location, price_display, views_count, enquiries_count, status
     FROM properties
     ORDER BY views_count DESC
     LIMIT $1`,
    [limit]
  );
  return res.rows.map((row) => ({
    _id: row.id,
    id: row.id,
    title: row.title,
    slug: row.slug,
    category: row.category,
    location: row.location,
    priceDisplay: row.price_display,
    viewsCount: Number(row.views_count || 0),
    enquiriesCount: Number(row.enquiries_count || 0),
    status: row.status,
  }));
};

const getCategoryBreakdown = async () => {
  const pool = getPool();
  const res = await pool.query(
    `SELECT category, COUNT(*)::int AS count
     FROM properties
     GROUP BY category
     ORDER BY count DESC`
  );
  return res.rows.map((row) => ({ category: row.category, count: row.count }));
};

const findAllForSitemap = async () => {
  const pool = getPool();
  const res = await pool.query('SELECT slug, updated_at FROM properties WHERE published = TRUE ORDER BY created_at DESC');
  return res.rows.map((row) => ({ slug: row.slug, updatedAt: row.updated_at }));
};

module.exports = {
  toCard,
  findPaginated,
  findBySlugOrId,
  findBySlug,
  findRelated,
  setFeatured,
  create,
  insertMany,
  updateById,
  deleteById,
  count,
  incrementViewsBySlug,
  incrementEnquiriesById,
  findTop,
  getCategoryBreakdown,
  findAllForSitemap,
};
