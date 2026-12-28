// Media storage. With PostgreSQL the bytes live in the database, so they survive restarts,
// redeploys and serverless instances (Vercel's /tmp does not). Without a database, or with
// STORAGE_DRIVER=disk, files are kept in server/media-store.
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { getPool, isDbReady } = require('../config/db');

const MB = 1024 * 1024;
// Below the 4.5 MB request limit of Vercel functions.
const CHUNK_SIZE = 3 * MB;

const TYPES = {
  jpg: ['image/jpeg', 'image'],
  jpeg: ['image/jpeg', 'image'],
  png: ['image/png', 'image'],
  webp: ['image/webp', 'image'],
  gif: ['image/gif', 'image'],
  avif: ['image/avif', 'image'],
  mp4: ['video/mp4', 'video'],
  webm: ['video/webm', 'video'],
  pdf: ['application/pdf', 'document'],
  doc: ['application/msword', 'document'],
  docx: ['application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'document'],
  xls: ['application/vnd.ms-excel', 'document'],
  xlsx: ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'document'],
  ppt: ['application/vnd.ms-powerpoint', 'document'],
  pptx: ['application/vnd.openxmlformats-officedocument.presentationml.presentation', 'document'],
  txt: ['text/plain', 'document'],
};

const limits = () => ({
  image: 8 * MB,
  video: (Number(process.env.MAX_VIDEO_MB) || 100) * MB,
  document: 15 * MB,
});

const httpError = (status, message) => Object.assign(new Error(message), { status });

const describeFile = (name, size) => {
  const ext = path.extname(String(name || '')).slice(1).toLowerCase();
  const type = TYPES[ext];
  if (!type) throw httpError(400, `"${name}" is not a supported file type`);
  const [mimeType, kind] = type;
  const max = limits()[kind];
  if (!Number.isInteger(size) || size <= 0) throw httpError(400, `"${name}" is empty`);
  if (size > max) throw httpError(413, `"${name}" is too large. The limit for ${kind}s is ${Math.round(max / MB)} MB`);
  return { mimeType, kind };
};

// Checks the first bytes so a renamed file cannot pose as another type.
const matchesSignature = (mimeType, head) => {
  const hex = head.subarray(0, 12).toString('hex');
  const ascii = head.subarray(0, 12).toString('latin1');
  if (mimeType === 'image/jpeg') return hex.startsWith('ffd8ff');
  if (mimeType === 'image/png') return hex.startsWith('89504e47');
  if (mimeType === 'image/gif') return ascii.startsWith('GIF8');
  if (mimeType === 'image/webp') return ascii.startsWith('RIFF') && ascii.slice(8, 12) === 'WEBP';
  if (mimeType === 'image/avif' || mimeType === 'video/mp4') return ascii.slice(4, 8) === 'ftyp';
  if (mimeType === 'video/webm') return hex.startsWith('1a45dfa3');
  if (mimeType === 'application/pdf') return ascii.startsWith('%PDF');
  if (mimeType === 'text/plain') return !head.includes(0);
  if (mimeType.includes('openxmlformats')) return hex.startsWith('504b0304');
  return hex.startsWith('d0cf11e0'); // legacy Office formats
};

const safeName = (name) =>
  String(name || 'file')
    .replace(/[^a-zA-Z0-9._-]+/g, '-')
    .replace(/^[-.]+/, '')
    .slice(-80) || 'file';

const mediaUrl = (file) => `/api/media/${file.id}/${encodeURIComponent(safeName(file.originalName))}`;

const MEDIA_ID = /\/api\/media\/([0-9a-f-]{36})/g;
const mediaIdsIn = (value) => [...new Set([...JSON.stringify(value || '').matchAll(MEDIA_ID)].map((m) => m[1]))];

const useDb = () => process.env.STORAGE_DRIVER !== 'disk' && isDbReady();

const diskDir = () => {
  const dir =
    process.env.MEDIA_DIR ||
    (process.env.VERCEL ? path.join('/tmp', 'sunlight-media') : path.join(__dirname, '..', 'media-store'));
  fs.mkdirSync(dir, { recursive: true });
  return dir;
};
const diskPath = (id, ext) => path.join(diskDir(), `${id}.${ext}`);
const validId = (id) => /^[0-9a-f-]{36}$/.test(String(id));

const toFile = (row) =>
  row && {
    id: row.id,
    originalName: row.original_name,
    mimeType: row.mime_type,
    size: Number(row.size),
    visibility: row.visibility,
    complete: row.complete,
  };

const get = async (id) => {
  if (!validId(id)) return null;
  if (useDb()) {
    const res = await getPool().query('SELECT * FROM media_files WHERE id = $1', [id]);
    return toFile(res.rows[0]) || null;
  }
  try {
    return JSON.parse(fs.readFileSync(diskPath(id, 'json'), 'utf8'));
  } catch {
    return null;
  }
};

const create = async ({ name, size, visibility = 'public' }) => {
  const { mimeType } = describeFile(name, size);
  const file = {
    id: crypto.randomUUID(),
    originalName: String(name).slice(-180),
    mimeType,
    size,
    visibility: visibility === 'private' ? 'private' : 'public',
    complete: false,
  };
  if (useDb()) {
    // Drop uploads that were abandoned halfway.
    await getPool().query("DELETE FROM media_files WHERE NOT complete AND created_at < NOW() - INTERVAL '1 day'");
    await getPool().query(
      'INSERT INTO media_files (id, original_name, mime_type, size, visibility) VALUES ($1, $2, $3, $4, $5)',
      [file.id, file.originalName, mimeType, size, file.visibility]
    );
  } else {
    fs.writeFileSync(diskPath(file.id, 'bin'), Buffer.alloc(0));
    fs.writeFileSync(diskPath(file.id, 'json'), JSON.stringify(file));
  }
  return { ...file, chunkSize: CHUNK_SIZE, chunks: Math.ceil(size / CHUNK_SIZE) };
};

const putChunk = async (id, idx, data) => {
  const file = await get(id);
  if (!file) throw httpError(404, 'Upload not found');
  if (file.complete) throw httpError(409, 'This upload is already finished');
  const chunks = Math.ceil(file.size / CHUNK_SIZE);
  const expected = idx === chunks - 1 ? file.size - idx * CHUNK_SIZE : CHUNK_SIZE;
  if (!Number.isInteger(idx) || idx < 0 || idx >= chunks || !Buffer.isBuffer(data) || data.length !== expected) {
    throw httpError(400, 'Upload piece has the wrong size. Please upload the file again');
  }
  if (idx === 0 && !matchesSignature(file.mimeType, data)) {
    throw httpError(400, `"${file.originalName}" does not look like a valid ${path.extname(file.originalName)} file`);
  }
  if (useDb()) {
    await getPool().query(
      'INSERT INTO media_chunks (media_id, idx, data) VALUES ($1, $2, $3) ON CONFLICT (media_id, idx) DO UPDATE SET data = EXCLUDED.data',
      [id, idx, data]
    );
  } else {
    const fd = fs.openSync(diskPath(id, 'bin'), 'r+');
    try {
      fs.writeSync(fd, data, 0, data.length, idx * CHUNK_SIZE);
    } finally {
      fs.closeSync(fd);
    }
  }
};

const complete = async (id) => {
  const file = await get(id);
  if (!file) throw httpError(404, 'Upload not found');
  if (useDb()) {
    const res = await getPool().query(
      'SELECT COALESCE(SUM(octet_length(data)), 0)::bigint AS total FROM media_chunks WHERE media_id = $1',
      [id]
    );
    if (Number(res.rows[0].total) !== file.size) throw httpError(400, 'Upload is incomplete. Please try again');
    await getPool().query('UPDATE media_files SET complete = TRUE WHERE id = $1', [id]);
  } else {
    if (fs.statSync(diskPath(id, 'bin')).size !== file.size) throw httpError(400, 'Upload is incomplete. Please try again');
    fs.writeFileSync(diskPath(id, 'json'), JSON.stringify({ ...file, complete: true }));
  }
  return { ...file, complete: true, url: mediaUrl(file) };
};

const saveBuffer = async (name, buffer, visibility) => {
  const file = await create({ name, size: buffer.length, visibility });
  try {
    for (let i = 0; i < file.chunks; i += 1) {
      await putChunk(file.id, i, buffer.subarray(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE));
    }
    return await complete(file.id);
  } catch (error) {
    await remove(file.id);
    throw error;
  }
};

// Yields the bytes of [start, end] (inclusive) one stored chunk at a time.
async function* readRange(file, start, end) {
  if (!useDb()) {
    for await (const part of fs.createReadStream(diskPath(file.id, 'bin'), { start, end })) yield part;
    return;
  }
  for (let idx = Math.floor(start / CHUNK_SIZE); idx <= Math.floor(end / CHUNK_SIZE); idx += 1) {
    const res = await getPool().query('SELECT data FROM media_chunks WHERE media_id = $1 AND idx = $2', [file.id, idx]);
    if (!res.rows[0]) throw new Error(`Missing chunk ${idx} of ${file.id}`);
    const base = idx * CHUNK_SIZE;
    yield res.rows[0].data.subarray(Math.max(0, start - base), Math.min(CHUNK_SIZE, end - base + 1));
  }
}

const readAll = async (file) => {
  const parts = [];
  for await (const part of readRange(file, 0, file.size - 1)) parts.push(part);
  return Buffer.concat(parts);
};

const remove = async (id) => {
  if (!validId(id)) return;
  if (useDb()) {
    await getPool().query('DELETE FROM media_files WHERE id = $1', [id]);
    return;
  }
  for (const ext of ['bin', 'json']) fs.rmSync(diskPath(id, ext), { force: true });
};

// After a listing or page stops using some files, delete those nothing else points at.
const removeUnreferenced = async (ids) => {
  if (!ids.length) return;
  try {
    if (useDb()) {
      for (const id of ids) {
        const res = await getPool().query(
          `SELECT EXISTS (SELECT 1 FROM properties p WHERE p::text LIKE $1)
               OR EXISTS (SELECT 1 FROM site_contents s WHERE s::text LIKE $1)
               OR EXISTS (SELECT 1 FROM enquiries e WHERE e.replies::text LIKE $1) AS used`,
          [`%${id}%`]
        );
        if (!res.rows[0].used) await remove(id);
      }
      return;
    }
    const { readStore } = require('../config/localFallback');
    const text = JSON.stringify(readStore());
    for (const id of ids) if (!text.includes(id)) await remove(id);
  } catch (error) {
    console.warn('[Storage] Cleanup skipped:', error.message);
  }
};

module.exports = {
  CHUNK_SIZE,
  describeFile,
  safeName,
  mediaUrl,
  mediaIdsIn,
  get,
  create,
  putChunk,
  complete,
  saveBuffer,
  readRange,
  readAll,
  remove,
  removeUnreferenced,
  limits,
};
