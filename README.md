# Sunlight Realtors — Real Estate Web Application & Admin Portal

Full-stack real estate platform for **Sunlight Realtors** (*"We Deliver Promises"*), featuring a public property discovery website, database-backed enquiry system with email notifications, dynamic SEO/JSON-LD metadata, and a JWT-protected Admin CMS & Analytics portal powered by **React**, **Express**, and **PostgreSQL**.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| **Frontend** | React 18, Vite, React Router v6, Tailwind CSS, Axios, Lucide React |
| **Backend** | Node.js, Express 4, Multer, Nodemailer, Helmet, Compression, CORS |
| **Database** | PostgreSQL (`pg` driver) — compatible with Neon, Supabase, Render, Railway, or local PostgreSQL (with automatic local JSON fallback when `DATABASE_URL` is not configured) |
| **Authentication** | JWT (`jsonwebtoken`, HS256) + `bcryptjs` password hashing |
| **Contact & Email** | Nodemailer SMTP: new enquiry notifications and replies from `/admin` |
| **Hosting** | Vercel (static Vite build + `/api/index.js` serverless Express handler via `vercel.json`) or single-server Node.js |

---

## Dependencies Reference (For New Developers)

### Frontend (`client/package.json`)
| Package | Version | Purpose |
| --- | --- | --- |
| `react` / `react-dom` | `^18.3.1` | Core UI library |
| `react-router-dom` | `^6.28.1` | Client-side routing (`/`, `/feature-projects`, `/property/:slug`, `/admin`, etc.) |
| `axios` | `^1.7.9` | HTTP client with JWT request/401 response interceptors (`client/src/utils/api.js`) |
| `lucide-react` | `^0.469.0` | UI icon library |
| `vite` + `@vitejs/plugin-react` | `^4.3.4` (plugin) | Dev server, HMR, route code-splitting & vendor chunk bundling |
| `tailwindcss`, `postcss`, `autoprefixer` | `^3.4.17` / `^8.4.49` / `^10.4.20` | Utility-first CSS styling |

### Backend (`server/package.json` & root `package.json`)
| Package | Version | Purpose |
| --- | --- | --- |
| `express` | `^4.21.2` | REST API framework & production static server |
| `pg` | `^8.23.1` | PostgreSQL connection pool and parameterized SQL queries |
| `jsonwebtoken` | `^9.0.2` | Signs and verifies `HS256` Admin JWT tokens |
| `bcryptjs` | `^2.4.3` | Hashes and verifies admin passwords |
| `multer` | `^1.4.5-lts.1` | Multipart image/PDF uploads (`server/uploads/` locally, `/tmp` on Vercel) |
| `nodemailer` | `^6.9.16` | Sends HTML/text enquiry replies via SMTP |
| `dotenv` | `^16.4.7` | Loads `server/.env` variables in local/server environments |
| `cors` | `^2.8.5` | Cross-origin resource sharing configuration |
| `helmet` | `^8.0.0` | HTTP security headers |
| `compression` | `^1.7.4` | Gzip/Brotli response compression |

> **Important Note for Package Updates:** Backend dependencies are mirrored in both root `package.json` (used by Vercel serverless bundling for `api/index.js`) and `server/package.json` (used when running `server/` standalone). Keep both in sync if adding new backend packages.

---

## Project Structure

```text
Real-State/
├── api/
│   └── index.js                      # Vercel serverless entry exporting Express app
├── client/                           # React + Vite + Tailwind CSS Frontend
│   ├── public/images/                # Optimized brand logo (sunlight-logo.jpg), floorplan SVG & property visuals
│   ├── src/
│   │   ├── components/
│   │   │   ├── admin/                # AnalyticsTab, PropertiesTab, EnquiriesTab, WebsiteCmsTab
│   │   │   ├── EnquiryModal.jsx      # Floor plan / property enquiry popup modal
│   │   │   ├── Layout.jsx            # Header navbar, dropdowns, footer, RERA disclaimer
│   │   │   ├── PropertyCard.jsx      # Listing card with wishlist & compare controls
│   │   │   └── SeoHead.jsx           # Dynamic <title>, meta, OG/Twitter tags & JSON-LD schemas
│   │   ├── context/
│   │   │   └── SiteContext.jsx       # Global CMS & property state + localStorage SWR cache
│   │   ├── pages/                    # Home, FeatureProjects, ProjectsCategories, ProjectDetail, Builders, Contact, Legal, Admin
│   │   ├── utils/api.js              # Axios instance, JWT interceptors, idle-deferred telemetry
│   │   ├── App.jsx                   # Lazy-loaded route definitions
│   │   └── main.jsx
│   ├── .env.example
│   └── vite.config.js                # Dev proxy (/api, /uploads) + manual vendor chunking
├── server/                           # Node.js + Express + PostgreSQL Backend
│   ├── config/
│   │   ├── db.js                     # PostgreSQL Pool, SSL auto-detection & connection status
│   │   ├── schema.js                 # Auto-creates PostgreSQL tables & indexes
│   │   ├── seed.js                   # Idempotent seeding for admin user, site content & properties
│   │   ├── seedData.js               # Default Sunlight Realtors properties & CMS content
│   │   ├── seedRunner.js             # CLI script (`npm run seed`)
│   │   └── localFallback.js          # JSON fallback store when DATABASE_URL is not configured
│   ├── middleware/
│   │   ├── auth.js                   # JWT `protectAdmin` middleware (Bearer HS256)
│   │   └── upload.js                 # Multer disk upload handler
│   ├── models/                       # PostgreSQL repository modules (User, Property, SiteContent, Enquiry, AnalyticsEvent)
│   ├── routes/                       # auth, properties, siteContent, enquiries, analytics, seo
│   ├── utils/mailer.js               # Nodemailer SMTP transporter & config resolver
│   ├── .env.example
│   └── server.js                     # Express app, lazy DB init middleware & single-server entry
├── package.json                      # Root dependencies for Vercel serverless runtime
└── vercel.json                       # Vercel build, Edge cache headers & /api/* rewrites
```

---

## PostgreSQL Schema

Tables are created automatically in `server/config/schema.js`:
- `users` — Admin/editor accounts (`id`, `name`, `email`, `password` bcrypt hash, `role`, `last_login_at`).
- `properties` — Property listings, pricing, location, status, SEO fields, `views_count`, `enquiries_count`, and JSONB lists (`gallery_images`, `overview_points`, `highlights`, `location_advantages`, `development_details`, `amenities`).
- `site_contents` — Live CMS configuration (`brand`, `home_hero`, `pillars`, `building_dreams`, `why_choose_us`, `feedback_section`, `contact_page`, `categories`, `builders`, `footer`, `smtp_config`).
- `enquiries` — Customer enquiries from Contact Us and Floor Plan modals (`status`: `new` | `replied` | `closed`, plus `replies` JSONB log).
- `analytics_events` — Visitor telemetry (`page_view`, `property_view`, `whatsapp_click`, `floorplan_request`, `enquiry_submit`).

---

## API Routes

| Method & Path | Auth | Description |
| --- | --- | --- |
| `GET /api/health` | Public | Returns service health and PostgreSQL connection status |
| `POST /api/auth/login` | Public | Validates credentials and returns signed JWT |
| `GET /api/auth/me` | JWT | Verifies current session and returns user + DB status |
| `POST /api/auth/change-password` | JWT | Updates authenticated admin password |
| `POST /api/auth/reconnect-db` | JWT | Retries PostgreSQL connection & seeding |
| `GET /api/properties` | Public | Search, filter, sort and paginate published properties (`?all=1` with admin token includes unpublished) |
| `PUT /api/properties/featured` | JWT | Choose and order homepage featured projects |
| `POST /api/media/init`, `PUT /api/media/:id/chunk/:n`, `POST /api/media/:id/complete` | JWT | Upload images, videos and documents in pieces |
| `GET /api/media/:id/:name` | Public / JWT | Serve a stored file (supports Range; private attachments need a token or share link) |
| `DELETE /api/media/:id` | JWT | Delete an unused file |
| `POST /api/enquiries/:id/whatsapp` | JWT | Build a WhatsApp click-to-chat link and log it |
| `GET /api/properties/:slug` | Public | Single property detail + related properties (Edge cached) |
| `POST / PUT / DELETE /api/properties` | JWT | Create, update, or delete property listings |
| `POST /api/properties/upload` | JWT | Upload up to 15 property images/brochures |
| `GET /api/site-content` | Public | Public CMS copy, brand details & logo (Edge cached) |
| `GET / PUT /api/site-content/admin` | JWT | Read/update full CMS settings and SMTP config |
| `POST /api/enquiries` | Public | Save Contact Us or Floor Plan enquiry to PostgreSQL |
| `GET /api/enquiries` | JWT | List enquiries and SMTP readiness |
| `POST /api/enquiries/:id/reply` | JWT | Email customer reply via Nodemailer SMTP & log reply |
| `PATCH /api/enquiries/:id/status` | JWT | Update enquiry status (`new`, `replied`, `closed`) |
| `POST /api/analytics/track` | Public | Record non-blocking visitor/property analytics event |
| `GET /api/analytics/dashboard` | JWT | KPI summary, top properties, category breakdown, recent events |
| `GET /robots.txt` & `GET /sitemap.xml` | Public | Dynamic SEO crawler directives and XML sitemap |

---

## Local Setup & Development

### 1. Prerequisites
- **Node.js** v18+ (tested on Node v26)
- A **PostgreSQL** database URL (e.g., [Neon](https://neon.tech), [Supabase](https://supabase.com), or local PostgreSQL)

### 2. Configure Environment Files
Copy both example files:
```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

Update `server/.env`:
- `DATABASE_URL` — PostgreSQL connection string (`postgresql://...`)
- `JWT_SECRET` — strong random secret string
- Admin login email is fixed to `sunlightrealtors@gmail.com`. Sign-in needs an emailed one-time code, so the `SMTP_*` variables must be set.
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM_EMAIL` — optional SMTP credentials for replying to enquiries from `/admin`

Update `client/.env`:
- `VITE_API_URL=http://localhost:5000/api`
- `VITE_SITE_URL=http://localhost:5173`

### 3. Install Dependencies
```bash
cd server && npm install
cd ../client && npm install
```
*(On Windows PowerShell if `npm` scripts are blocked by execution policy, use `npm.cmd` instead of `npm`.)*

### 4. Seed PostgreSQL (Optional — Server Also Auto-Seeds on Boot)
```bash
cd server
npm run seed
```

### 5. Run Development Servers (2 Terminals)
Terminal 1 — Backend API (`http://localhost:5000`):
```bash
cd server
npm run dev
```

Terminal 2 — Frontend Vite (`http://localhost:5173`):
```bash
cd client
npm run dev
```

- Public site: `http://localhost:5173`
- Admin portal: `http://localhost:5173/admin`

### 6. Single-Server Production Preview
```bash
cd client && npm run build
cd ../server && npm start
```
Express serves both `/api/*` and the compiled `client/dist/` bundle on `http://localhost:5000`.

---

## Deploying to Vercel

1. Push the repository to GitHub (keep `server/.env` and `client/.env` uncommitted — `.gitignore` excludes them).
2. Import the repository in Vercel with **Root Directory** set to `./`.
3. Add Environment Variables in **Vercel → Project Settings → Environment Variables**:
   - `DATABASE_URL` (your Neon/PostgreSQL URL)
   - `JWT_SECRET`, `JWT_EXPIRES_IN=7d`
   - `ADMIN_NAME`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SITE_URL`
   - `VITE_API_URL=/api`
   - `SITE_URL`, `VITE_SITE_URL`, `CLIENT_URL` (your `https://<project>.vercel.app` URL)
   - `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM_NAME`, `SMTP_FROM_EMAIL`
4. Deploy and verify `https://<your-vercel-domain>/api/health` returns `"ok": true`, `"provider": "postgresql"`, and `"connected": true`.

> **Uploads:** files uploaded in `/admin` are stored in PostgreSQL, so they survive restarts and redeploys. Large videos use database space quickly; see `docs/ENHANCEMENT_REPORT.md`.
