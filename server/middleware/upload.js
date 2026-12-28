const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Files uploaded before media moved to storage.js are still served from here.
const uploadsDir = process.env.VERCEL
  ? path.join('/tmp', 'sunlight-uploads')
  : path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024, files: 15 },
});

module.exports = { upload, uploadsDir };
