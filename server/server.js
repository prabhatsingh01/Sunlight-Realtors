const path = require('path');
const fs = require('fs');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const dotenv = require('dotenv');

dotenv.config({ path: path.join(__dirname, '.env') });

const { connectDB, getDbStatus, isDbReady } = require('./config/db');
const { ensureDatabaseSeeded } = require('./config/seed');
const { uploadsDir } = require('./middleware/upload');

const authRoutes = require('./routes/auth');
const propertyRoutes = require('./routes/properties');
const siteContentRoutes = require('./routes/siteContent');
const enquiryRoutes = require('./routes/enquiries');
const analyticsRoutes = require('./routes/analytics');
const seoRoutes = require('./routes/seo');
const mediaRoutes = require('./routes/media');
const mapRoutes = require('./routes/maps');

const app = express();

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: false,
    // Map tiles and video players refuse requests that do not say which site is asking.
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  })
);
app.use(compression());
const allowedOrigins = [
  process.env.CLIENT_URL ? process.env.CLIENT_URL.replace(/\/$/, '') : null,
  'http://localhost:5173',
  'http://localhost:5000',
].filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (
        !origin ||
        allowedOrigins.includes(origin) ||
        origin.endsWith('.vercel.app')
      ) {
        return callback(null, true);
      }
      return callback(null, true);
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Uploaded property images & brochures
app.use('/uploads', express.static(uploadsDir));

// Ensure PostgreSQL is connected & seeded once (supports serverless cold starts)
let initPromise = null;
const ensureInitialized = async () => {
  if (isDbReady()) return;
  if (!initPromise) {
    initPromise = (async () => {
      const dbResult = await connectDB();
      if (dbResult.connected) {
        await ensureDatabaseSeeded();
      }
    })().finally(() => {
      initPromise = null;
    });
  }
  await initPromise;
};

app.use('/api', async (req, res, next) => {
  try {
    await ensureInitialized();
  } catch (err) {
    console.error('[Init Error]', err.message);
  }
  // With a database configured, never answer from the temporary demo store: it would show
  // sample listings, "lose" uploaded pictures and silently drop anything saved.
  const db = getDbStatus();
  if (db.configured && !isDbReady() && req.path !== '/health') {
    res.set({ 'Cache-Control': 'no-store', 'Retry-After': '3' });
    return res.status(503).json({ message: 'The service is starting up. Please try again in a moment.' });
  }
  return next();
});

// API routes
app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    service: 'Sunlight Realtors API',
    timestamp: new Date().toISOString(),
    db: getDbStatus(),
  });
});

app.use('/api/media', mediaRoutes);
app.use('/api/maps', mapRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/properties', propertyRoutes);
app.use('/api/site-content', siteContentRoutes);
app.use('/api/enquiries', enquiryRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/', seoRoutes);

// Serve built React frontend in local/VM production (Vercel serves static assets directly)
const clientDist = path.join(__dirname, '..', 'client', 'dist');
if (!process.env.VERCEL && fs.existsSync(clientDist)) {
  app.use(
    express.static(clientDist, {
      // Built files carry a content hash in their name, so they never change.
      setHeaders: (res, file) => {
        if (file.includes(`${path.sep}assets${path.sep}`)) res.set('Cache-Control', 'public, max-age=31536000, immutable');
      },
    })
  );
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/') || req.path.startsWith('/uploads/')) {
      return next();
    }
    return res.sendFile(path.join(clientDist, 'index.html'));
  });
}

// Centralized error handler
app.use((err, req, res, next) => {
  console.error('[Server Error]', err);
  const status = err.status || (err.name === 'MulterError' ? 400 : 500);
  res.status(status).json({
    message: status < 500 ? err.message : 'Internal Server Error',
  });
});

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  const dbResult = await connectDB();
  if (dbResult.connected) {
    await ensureDatabaseSeeded();
  }
  app.listen(PORT, () => {
    console.log(`[Sunlight Realtors Server] Running on http://localhost:${PORT}`);
  });
};

if (require.main === module) {
  startServer();
}

module.exports = { app, startServer };
