const express = require('express');
const jwt = require('jsonwebtoken');
const storage = require('../utils/storage');
const { protectAdmin, getJwtSecret, extractBearerToken } = require('../middleware/auth');

const router = express.Router();

// A range answer is capped so one response stays within serverless limits; players ask again.
const MAX_RANGE = storage.CHUNK_SIZE;

const fail = (res, error) => {
  if (!error.status) console.error('[Media Error]', error);
  return res.status(error.status || 500).json({ message: error.status ? error.message : 'Media operation failed' });
};

const isAdminToken = (token) => {
  try {
    return ['admin', 'editor'].includes(jwt.verify(token, getJwtSecret(), { algorithms: ['HS256'] }).role);
  } catch {
    return false;
  }
};

// Time-limited link to a private file, used when a document is shared over WhatsApp.
const signShare = (id, days = 7) =>
  jwt.sign({ media: id, purpose: 'share' }, getJwtSecret(), { algorithm: 'HS256', expiresIn: `${days}d` });

const isShareToken = (token, id) => {
  try {
    const decoded = jwt.verify(String(token), getJwtSecret(), { algorithms: ['HS256'] });
    return decoded.purpose === 'share' && decoded.media === id;
  } catch {
    return false;
  }
};

// POST /api/media/init — start an upload
router.post('/init', protectAdmin, async (req, res) => {
  try {
    const { filename, size, visibility } = req.body;
    const file = await storage.create({ name: filename, size: Number(size), visibility });
    return res.status(201).json({ id: file.id, chunkSize: file.chunkSize, chunks: file.chunks });
  } catch (error) {
    return fail(res, error);
  }
});

// PUT /api/media/:id/chunk/:idx — one raw piece of the file
router.put(
  '/:id/chunk/:idx',
  protectAdmin,
  express.raw({ type: 'application/octet-stream', limit: storage.CHUNK_SIZE }),
  async (req, res) => {
    try {
      await storage.putChunk(req.params.id, Number(req.params.idx), req.body);
      return res.json({ ok: true });
    } catch (error) {
      return fail(res, error);
    }
  }
);

router.post('/:id/complete', protectAdmin, async (req, res) => {
  try {
    const file = await storage.complete(req.params.id);
    return res.status(201).json({
      id: file.id,
      url: file.url,
      name: file.originalName,
      size: file.size,
      mimeType: file.mimeType,
    });
  } catch (error) {
    return fail(res, error);
  }
});

// DELETE /api/media/:id — only removes files that no listing, page or reply uses
router.delete('/:id', protectAdmin, async (req, res) => {
  try {
    await storage.removeUnreferenced([req.params.id]);
    return res.json({ ok: true });
  } catch (error) {
    return fail(res, error);
  }
});

// GET /api/media/:id/:name — public files for everyone, private ones for admins or signed links
router.get(['/:id', '/:id/:name'], async (req, res) => {
  try {
    const file = await storage.get(req.params.id);
    if (!file || !file.complete) return res.status(404).json({ message: 'File not found' });

    const isPrivate = file.visibility === 'private';
    if (isPrivate && !isAdminToken(extractBearerToken(req)) && !isShareToken(req.query.share, file.id)) {
      return res.status(401).json({ message: 'This file is private or the link has expired' });
    }

    const inline = /^(image|video)\//.test(file.mimeType) || file.mimeType === 'application/pdf';
    res.set({
      'Content-Type': file.mimeType,
      'Accept-Ranges': 'bytes',
      'X-Content-Type-Options': 'nosniff',
      'Content-Disposition': `${inline ? 'inline' : 'attachment'}; filename="${storage.safeName(file.originalName)}"`,
      // A replaced file gets a new id, so a public file never changes.
      'Cache-Control': isPrivate ? 'private, no-store' : 'public, max-age=31536000, immutable',
    });
    // The site may be served from another origin than the API; let it embed PDFs and play videos.
    res.removeHeader('X-Frame-Options');

    let start = 0;
    let end = file.size - 1;
    const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
    if (range && (range[1] || range[2])) {
      if (range[1]) {
        start = Number(range[1]);
        if (range[2]) end = Math.min(end, Number(range[2]));
      } else {
        start = Math.max(0, file.size - Number(range[2]));
      }
      if (start > end || start >= file.size) {
        return res.status(416).set('Content-Range', `bytes */${file.size}`).end();
      }
      end = Math.min(end, start + MAX_RANGE - 1);
      res.status(206).set('Content-Range', `bytes ${start}-${end}/${file.size}`);
    }
    res.set('Content-Length', String(end - start + 1));
    if (req.method === 'HEAD') return res.end();

    for await (const part of storage.readRange(file, start, end)) {
      if (res.destroyed) return undefined;
      if (!res.write(part)) {
        await new Promise((resolve) => {
          res.once('drain', resolve);
          res.once('close', resolve);
        });
      }
    }
    return res.end();
  } catch (error) {
    if (res.headersSent) return res.destroy();
    return fail(res, error);
  }
});

module.exports = router;
module.exports.signShare = signShare;
