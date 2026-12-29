const express = require('express');
const { resolveMapLink } = require('../utils/mapLink');

const router = express.Router();

// GET /api/maps/resolve?url= — where a pasted Google Maps link points
router.get('/resolve', async (req, res) => {
  const location = await resolveMapLink(String(req.query.url || '').slice(0, 2000));
  res.set('Cache-Control', location ? 'public, max-age=3600, s-maxage=86400' : 'no-store');
  return res.json({ location });
});

module.exports = router;
