const express = require('express');
const Property = require('../models/Property');
const { readStore } = require('../config/localFallback');
const { isDbReady } = require('../config/db');

const router = express.Router();

router.get('/robots.txt', (req, res) => {
  const siteUrl = process.env.SITE_URL || 'https://sunlightrealtors.in';
  res.type('text/plain');
  res.send(
    [
      'User-agent: *',
      'Allow: /',
      'Disallow: /admin',
      `Sitemap: ${siteUrl}/sitemap.xml`,
    ].join('\n')
  );
});

router.get('/sitemap.xml', async (req, res) => {
  try {
    const siteUrl = (process.env.SITE_URL || 'https://sunlightrealtors.in').replace(/\/$/, '');
    const staticRoutes = [
      { loc: '/', priority: '1.0', changefreq: 'weekly' },
      { loc: '/about-us', priority: '0.9', changefreq: 'monthly' },
      { loc: '/feature-projects', priority: '0.9', changefreq: 'daily' },
      { loc: '/all-projects', priority: '0.9', changefreq: 'daily' },
      { loc: '/projects', priority: '0.9', changefreq: 'weekly' },
      { loc: '/builders', priority: '0.8', changefreq: 'monthly' },
      { loc: '/contact-us', priority: '0.8', changefreq: 'monthly' },
      { loc: '/terms-and-conditions', priority: '0.4', changefreq: 'yearly' },
      { loc: '/privacy-policy', priority: '0.4', changefreq: 'yearly' },
    ];

    let properties = [];
    if (isDbReady()) {
      properties = await Property.findAllForSitemap();
    } else {
      properties = (readStore().properties || []).filter((p) => p.published !== false);
    }

    const urls = [
      ...staticRoutes.map(
        (r) =>
          `  <url>\n    <loc>${siteUrl}${r.loc}</loc>\n    <changefreq>${r.changefreq}</changefreq>\n    <priority>${r.priority}</priority>\n  </url>`
      ),
      ...properties.map(
        (p) =>
          `  <url>\n    <loc>${siteUrl}/property/${p.slug}</loc>\n    <lastmod>${new Date(
            p.updatedAt || Date.now()
          ).toISOString()}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.85</priority>\n  </url>`
      ),
    ];

    res.type('application/xml');
    res.send(
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join(
        '\n'
      )}\n</urlset>`
    );
  } catch (error) {
    res.status(500).send('Error generating sitemap');
  }
});

module.exports = router;
