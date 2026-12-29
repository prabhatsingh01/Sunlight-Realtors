const express = require('express');
const Property = require('../models/Property');
const { protectAdmin, isAdminRequest } = require('../middleware/auth');
const storage = require('../utils/storage');
const { cleanProperty, checkPlotRange, slugify, badRequest } = require('../utils/validate');
const SiteContent = require('../models/SiteContent');
const { withDefaults } = require('../config/contentDefaults');
const { upload } = require('../middleware/upload');
const { applyMapLink } = require('../utils/mapLink');
const { readStore, writeStore } = require('../config/localFallback');
const { isDbReady } = require('../config/db');

const router = express.Router();

const filterAndSortArray = (items, query) => {
  let list = [...items];
  const { search, category, status, builder, bedrooms, minPrice, maxPrice, featured, sort } = query;

  if (search) {
    const q = search.toLowerCase().trim();
    list = list.filter(
      (p) =>
        (p.title || '').toLowerCase().includes(q) ||
        (p.location || '').toLowerCase().includes(q) ||
        (p.builder || '').toLowerCase().includes(q) ||
        (p.category || '').toLowerCase().includes(q) ||
        (p.configuration || '').toLowerCase().includes(q)
    );
  }

  if (category && category !== 'All') {
    const normalizedCat = category.toLowerCase().replace(/s$/, '');
    list = list.filter((p) => {
      const pCat = (p.category || '').toLowerCase().replace(/s$/, '');
      return pCat === normalizedCat || (p.category || '').toLowerCase().includes(category.toLowerCase());
    });
  }

  if (status && status !== 'All') {
    list = list.filter((p) => (p.status || '').toLowerCase() === status.toLowerCase());
  }

  if (builder && builder !== 'All') {
    list = list.filter((p) => (p.builder || '').toLowerCase().includes(builder.toLowerCase()));
  }

  if (bedrooms && bedrooms !== 'All') {
    list = list.filter(
      (p) => String(p.bedrooms || '') === String(bedrooms) || (p.configuration || '').includes(`${bedrooms}BHK`)
    );
  }

  if (minPrice) {
    const min = Number(minPrice);
    if (!Number.isNaN(min)) list = list.filter((p) => (p.priceNumericLakhs || 0) >= min);
  }

  if (maxPrice) {
    const max = Number(maxPrice);
    if (!Number.isNaN(max)) list = list.filter((p) => (p.priceNumericLakhs || 0) <= max);
  }

  if (featured === 'true') {
    list = list.filter((p) => p.featured && p.featuredVisible !== false);
  }
  if (!query.includeUnpublished) list = list.filter((p) => p.published !== false);

  if (featured === 'true' && !sort) {
    list.sort((a, b) => (a.featuredOrder || 0) - (b.featuredOrder || 0));
  } else if (sort === 'price_asc') {
    list.sort((a, b) => (a.priceNumericLakhs || 0) - (b.priceNumericLakhs || 0));
  } else if (sort === 'price_desc') {
    list.sort((a, b) => (b.priceNumericLakhs || 0) - (a.priceNumericLakhs || 0));
  } else if (sort === 'popular') {
    list.sort((a, b) => (b.viewsCount || 0) - (a.viewsCount || 0));
  } else {
    list.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
  }

  return list;
};

const sendError = (res, error, fallback) => {
  if (!error.status) console.error('[Properties]', error);
  return res.status(error.status || 500).json({ message: error.status ? error.message : fallback });
};

// Always revalidate, so admin changes show on the website at once (unchanged data still answers 304).
const setCache = (res, admin) => {
  res.set('Cache-Control', admin ? 'no-store' : 'no-cache');
  res.vary('Authorization');
};

// GET /api/properties — visitors see published listings; a signed-in admin may ask for all
router.get('/', async (req, res) => {
  try {
    const { page = 1, limit = 50 } = req.query;
    const admin = isAdminRequest(req);
    const query = { ...req.query, includeUnpublished: admin && req.query.all === '1' };
    setCache(res, query.includeUnpublished);

    if (isDbReady()) {
      const result = await Property.findPaginated(query);
      return res.json(result);
    }

    const store = readStore();
    const filtered = filterAndSortArray(store.properties, query);
    const pageNum = Math.max(1, Number(page));
    const limitNum = Math.min(100, Math.max(1, Number(limit)));
    const paged = filtered.slice((pageNum - 1) * limitNum, pageNum * limitNum);

    return res.json({
      properties: query.view === 'card' ? paged.map(Property.toCard) : paged,
      total: filtered.length,
      page: pageNum,
      totalPages: Math.ceil(filtered.length / limitNum),
    });
  } catch (error) {
    return sendError(res, error, 'Failed to fetch properties');
  }
});

// GET /api/properties/:slug
router.get('/:slug', async (req, res) => {
  try {
    const { slug } = req.params;
    const admin = isAdminRequest(req);
    setCache(res, admin);

    if (isDbReady()) {
      const prop = await Property.findBySlugOrId(slug);
      if (prop && !prop.published && !admin) return res.status(404).json({ message: 'Property not found' });
      if (!prop) return res.status(404).json({ message: 'Property not found' });

      const related = await Property.findRelated(prop.id, 3);
      return res.json({ property: prop, related });
    }

    const store = readStore();
    const prop = store.properties.find((p) => p.slug === slug || p._id === slug);
    if (!prop || (prop.published === false && !admin)) return res.status(404).json({ message: 'Property not found' });

    const related = store.properties.filter((p) => p._id !== prop._id && p.published !== false).slice(0, 3);
    return res.json({ property: prop, related });
  } catch (error) {
    return sendError(res, error, 'Failed to load property');
  }
});

// POST /api/properties/upload (Admin upload for property pictures)
router.post('/upload', protectAdmin, upload.array('images', 15), async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ message: 'No files uploaded' });
    }
    // Check every file before saving any of them.
    req.files.forEach((f) => storage.describeFile(f.originalname, f.size));
    const saved = [];
    for (const f of req.files) saved.push(await storage.saveBuffer(f.originalname, f.buffer));
    return res.status(201).json({
      urls: saved.map((f) => f.url),
      files: saved.map((f) => ({ filename: f.id, originalName: f.originalName, url: f.url, size: f.size })),
    });
  } catch (error) {
    return sendError(res, error, 'Upload failed');
  }
});

// PUT /api/properties/featured (Admin: choose, order and show/hide homepage projects)
router.put('/featured', protectAdmin, async (req, res) => {
  try {
    const items = req.body.items;
    if (!Array.isArray(items)) throw badRequest('Send the list of featured projects');
    const clean = items.map((i) => ({ id: String(i?.id || ''), visible: i?.visible !== false }));
    if (new Set(clean.map((i) => i.id)).size !== clean.length) throw badRequest('A project is listed twice');

    const content = isDbReady() ? await SiteContent.getMain() : readStore().siteContent;
    const max = Number(withDefaults(content).featuredSettings.maxItems) || 6;
    if (clean.length > max) throw badRequest(`You can feature at most ${max} projects`);

    if (isDbReady()) {
      await Property.setFeatured(clean);
    } else {
      const store = readStore();
      if (clean.some((i) => !store.properties.some((p) => p._id === i.id))) {
        throw badRequest('A selected project no longer exists');
      }
      store.properties.forEach((p) => {
        const index = clean.findIndex((i) => i.id === p._id);
        Object.assign(p, {
          featured: index >= 0,
          featuredOrder: index + 1,
          featuredVisible: index >= 0 ? clean[index].visible : true,
        });
      });
      writeStore(store);
    }
    return res.json({ message: 'Featured projects updated' });
  } catch (error) {
    return sendError(res, error, 'Failed to update featured projects');
  }
});

// POST /api/properties (Admin create property)
router.post('/', protectAdmin, async (req, res) => {
  try {
    const payload = await applyMapLink(cleanProperty(req.body));
    payload.slug = payload.slug || slugify(payload.title) || 'property';
    if (!payload.publishedDate) {
      payload.publishedDate = new Date().toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      });
    }

    if (isDbReady()) {
      const exists = await Property.findBySlug(payload.slug);
      if (exists) {
        payload.slug = `${payload.slug}-${Date.now().toString().slice(-4)}`;
      }
      const created = await Property.create(payload);
      return res.status(201).json({ property: created });
    }

    const store = readStore();
    if (store.properties.some((p) => p.slug === payload.slug)) {
      payload.slug = `${payload.slug}-${Date.now().toString().slice(-4)}`;
    }
    const created = {
      ...payload,
      _id: `prop-${Date.now()}`,
      viewsCount: 0,
      enquiriesCount: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    store.properties.unshift(created);
    writeStore(store);
    return res.status(201).json({ property: created });
  } catch (error) {
    return sendError(res, error, 'Failed to create property');
  }
});

// PUT /api/properties/:id (Admin update property)
router.put('/:id', protectAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const updates = cleanProperty(req.body, { partial: true });

    if (isDbReady()) {
      const before = await Property.findBySlugOrId(id);
      if (!before) return res.status(404).json({ message: 'Property not found' });
      checkPlotRange(updates, before);
      await applyMapLink(updates, before);
      if (updates.slug && updates.slug !== before.slug && (await Property.findBySlug(updates.slug))) {
        return res.status(409).json({ message: 'Another property already uses this web address' });
      }
      const updated = await Property.updateById(before.id, updates);
      const kept = new Set(storage.mediaIdsIn(updated));
      await storage.removeUnreferenced(storage.mediaIdsIn(before).filter((m) => !kept.has(m)));
      return res.json({ property: updated });
    }

    const store = readStore();
    const idx = store.properties.findIndex((p) => p._id === id || p.slug === id);
    if (idx === -1) return res.status(404).json({ message: 'Property not found' });

    if (updates.slug && store.properties.some((p, i) => i !== idx && p.slug === updates.slug)) {
      return res.status(409).json({ message: 'Another property already uses this web address' });
    }
    const before = store.properties[idx];
    checkPlotRange(updates, before);
    await applyMapLink(updates, before);
    store.properties[idx] = {
      ...before,
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    writeStore(store);
    await storage.removeUnreferenced(storage.mediaIdsIn(before));
    return res.json({ property: store.properties[idx] });
  } catch (error) {
    return sendError(res, error, 'Failed to update property');
  }
});

// DELETE /api/properties/:id (Admin delete property)
router.delete('/:id', protectAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    if (isDbReady()) {
      const deleted = await Property.deleteById(id);
      if (!deleted) return res.status(404).json({ message: 'Property not found' });
      await storage.removeUnreferenced(storage.mediaIdsIn(deleted));
      return res.json({ message: 'Property deleted successfully' });
    }

    const store = readStore();
    const idx = store.properties.findIndex((p) => p._id === id || p.slug === id);
    if (idx === -1) return res.status(404).json({ message: 'Property not found' });
    const [removed] = store.properties.splice(idx, 1);
    writeStore(store);
    await storage.removeUnreferenced(storage.mediaIdsIn(removed));
    return res.json({ message: 'Property deleted successfully' });
  } catch (error) {
    return sendError(res, error, 'Failed to delete property');
  }
});

module.exports = router;
