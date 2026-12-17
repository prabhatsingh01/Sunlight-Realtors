const express = require('express');
const Property = require('../models/Property');
const { protectAdmin } = require('../middleware/auth');
const { upload } = require('../middleware/upload');
const { readStore, writeStore } = require('../config/localFallback');
const { isDbReady } = require('../config/db');

const router = express.Router();

const slugify = (str) =>
  String(str || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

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
    list = list.filter((p) => p.featured);
  }

  if (sort === 'price_asc') {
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

// GET /api/properties
router.get('/', async (req, res) => {
  try {
    const { page = 1, limit = 50 } = req.query;
    res.set('Cache-Control', 'public, max-age=30, s-maxage=120, stale-while-revalidate=600');

    if (isDbReady()) {
      const result = await Property.findPaginated(req.query);
      return res.json(result);
    }

    const store = readStore();
    const filtered = filterAndSortArray(store.properties, req.query);
    const pageNum = Math.max(1, Number(page));
    const limitNum = Math.min(100, Math.max(1, Number(limit)));
    const paged = filtered.slice((pageNum - 1) * limitNum, pageNum * limitNum);

    return res.json({
      properties: paged,
      total: filtered.length,
      page: pageNum,
      totalPages: Math.ceil(filtered.length / limitNum),
    });
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Failed to fetch properties' });
  }
});

// GET /api/properties/:slug
router.get('/:slug', async (req, res) => {
  try {
    const { slug } = req.params;
    res.set('Cache-Control', 'public, max-age=30, s-maxage=120, stale-while-revalidate=600');

    if (isDbReady()) {
      const prop = await Property.findBySlugOrId(slug);
      if (!prop) return res.status(404).json({ message: 'Property not found' });

      const related = await Property.findRelated(prop.id, 3);
      return res.json({ property: prop, related });
    }

    const store = readStore();
    const prop = store.properties.find((p) => p.slug === slug || p._id === slug);
    if (!prop) return res.status(404).json({ message: 'Property not found' });

    const related = store.properties.filter((p) => p._id !== prop._id).slice(0, 3);
    return res.json({ property: prop, related });
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Failed to load property' });
  }
});

// POST /api/properties/upload (Admin upload for property pictures)
router.post('/upload', protectAdmin, upload.array('images', 15), (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ message: 'No files uploaded' });
    }
    const urls = req.files.map((f) => `/uploads/${f.filename}`);
    return res.status(201).json({
      urls,
      files: req.files.map((f) => ({
        filename: f.filename,
        originalName: f.originalname,
        url: `/uploads/${f.filename}`,
        size: f.size,
      })),
    });
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Upload failed' });
  }
});

// POST /api/properties (Admin create property)
router.post('/', protectAdmin, async (req, res) => {
  try {
    const payload = { ...req.body };
    if (!payload.title || !payload.priceDisplay || !payload.location || !payload.category) {
      return res.status(400).json({ message: 'Title, category, price, and location are required' });
    }

    payload.slug = payload.slug ? slugify(payload.slug) : slugify(payload.title);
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
    return res.status(500).json({ message: error.message || 'Failed to create property' });
  }
});

// PUT /api/properties/:id (Admin update property)
router.put('/:id', protectAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const updates = { ...req.body };
    delete updates._id;
    delete updates.id;

    if (isDbReady()) {
      const updated = await Property.updateById(id, updates);
      if (!updated) return res.status(404).json({ message: 'Property not found' });
      return res.json({ property: updated });
    }

    const store = readStore();
    const idx = store.properties.findIndex((p) => p._id === id || p.slug === id);
    if (idx === -1) return res.status(404).json({ message: 'Property not found' });

    store.properties[idx] = {
      ...store.properties[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    writeStore(store);
    return res.json({ property: store.properties[idx] });
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Failed to update property' });
  }
});

// DELETE /api/properties/:id (Admin delete property)
router.delete('/:id', protectAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    if (isDbReady()) {
      const deleted = await Property.deleteById(id);
      if (!deleted) return res.status(404).json({ message: 'Property not found' });
      return res.json({ message: 'Property deleted successfully' });
    }

    const store = readStore();
    const idx = store.properties.findIndex((p) => p._id === id || p.slug === id);
    if (idx === -1) return res.status(404).json({ message: 'Property not found' });
    store.properties.splice(idx, 1);
    writeStore(store);
    return res.json({ message: 'Property deleted successfully' });
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Failed to delete property' });
  }
});

module.exports = router;
