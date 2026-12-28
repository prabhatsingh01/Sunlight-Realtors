# Admin panel and website enhancement report

Date: 28 December 2026. Work is in the local working copy and is **not committed or deployed**.

## Before you deploy
1. **Back up the Neon database** (create a branch or take a dump). The first start of the new server runs a migration on it.
2. The migration only adds tables and columns, with one data change: the "featured" flag is reset and set on the 3 newest listings (the ones the homepage already shows).
3. **Change the admin password.** The initial one is committed in `server/config/adminAccount.js`.
4. Photos uploaded to the live site before this change were written to Vercel's temporary disk and cannot be recovered. Upload them again.

## 1. Implemented features
- **Videos:** MP4/WebM upload with progress, preview, replace, delete, several per property, YouTube/Vimeo links, thumbnail with play button, responsive player with loading and error states.
- **Floor plans:** several images or PDFs with title and description; zoom viewer and PDF view.
- **Content management:** banners, about, pillars, why-choose-us, services, testimonials, FAQs, contact details, enquiry texts, categories, builders, page headings, footer, legal pages; add, edit, reorder, hide and delete.
- **Listings:** gallery with primary image, replace, delete and reorder; brochure; price list; FAQs; publish/unpublish; search, filter and pagination.
- **Featured projects:** choose, order, hide, set a maximum; no duplicates; only published listings shown.
- **Plots:** plot size and unit instead of bedrooms/bathrooms; visitors switch between Sq. Ft, Sq. Yards, Sq. M, Acres, Hectares and Bigha (only after a regional Bigha value is set).
- **Enquiries:** reference number, property link, status, history, filters; email replies with attachments and private downloads; WhatsApp click-to-chat with editable message and 7-day document links.
- **Website:** property search bar, banner slider, site visit request, EMI calculator, RERA number, directions, section navigation, floating WhatsApp/call buttons.
- **Session:** the logo and site links no longer sign the admin out.

## 2. Bugs found and fixed
| Problem | Cause |
| --- | --- |
| Uploaded images missing in production | Saved to temporary disk; no `/uploads` rewrite; 4.5 MB request limit |
| Old data shown after saving | 30-second public cache |
| Signed out when moving around | Any `/auth/me` error deleted the token |
| Homepage ignored the admin's choice | It showed the 3 newest listings |
| "EWS (1 RK)" filter returned nothing | Brackets read as a pattern |
| Filters not resetting on link change | State not tied to the address |
| Enquiry marked replied when no email was sent | Status set regardless of result |
| Mail used port 587 whatever `SMTP_PORT` said | Saved default port overrode the environment |
| Unsafe input accepted | Unescaped reply HTML, SVG uploads, public fallback JWT secret |
| Property header text cut off on mid-size screens | Columns side by side too early |

## 3. Files
New: `server/config/{migrations,contentDefaults}.js`, `server/routes/media.js`, `server/utils/{storage,validate}.js`, `client/src/utils/{upload,units}.js`, `client/src/components/{Faq,Modal,UnitSelect}.jsx`, `client/src/components/property/*`, `client/src/components/admin/{FeaturedTab,fields}.jsx`, this report.
Modified: see `git status` (server routes, models, config, middleware, mailer; client pages, admin tabs, context; `vercel.json`, `.gitignore`, `README.md`, `server/.env.example`).

## 4. Database changes (migration `001_media_features_cms`, runs once)
- New tables: `schema_migrations`, `media_files`, `media_chunks`.
- `properties`: `videos`, `floor_plans`, `price_list`, `faqs`, `plot_size`, `plot_unit`, `rera_number`, `published`, `featured_order`, `featured_visible`; `featured` now defaults to false.
- `site_contents`: `extra`. `enquiries`: `visit_date`, `visit_mode`.

## 5. API changes
- New: `/api/media/*` (upload, serve, delete), `PUT /api/properties/featured`, `POST /api/enquiries/:id/whatsapp`.
- Changed: `GET /api/properties` hides unpublished (`?all=1` for admin) and is no longer cached; `POST /api/properties/upload` keeps its response shape; `POST /api/enquiries` now returns only `{ enquiry: { _id, reference }, message }`; `POST /api/enquiries/:id/reply` accepts `attachmentIds`; create/update routes validate input.

## 6. Storage
Files are stored in PostgreSQL in 3 MB pieces. Limits: images 8 MB, documents 15 MB, videos 100 MB (`MAX_VIDEO_MB`). Videos fill a small database plan fast (Neon's free tier is limited), so check your plan or use YouTube links. `STORAGE_DRIVER=disk` is only for a server with a permanent disk.

## 7. Environment variables
Existing: `DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `SITE_URL`, `CLIENT_URL`, `SMTP_*`, `VITE_API_URL`, `VITE_SITE_URL`.
New, all optional: `STORAGE_DRIVER`, `MEDIA_DIR`, `MAX_VIDEO_MB`, `PUBLIC_API_URL` (set it if the API is on a different address from the website, or shared document links will not open).

## 8. Testing
Environment: local PostgreSQL 19, a fake mail server, the built client, the in-app Chromium browser. Live data and real email were not touched.

| Test | Result |
| --- | --- |
| Upgrade of a database seeded by the previous version | Passed |
| 87 API checks: sign-in, access control, uploads, video ranges, listings, featured, content, enquiries, email attachments, WhatsApp links, analytics | Passed (87/87) |
| Uploads still served after a server restart | Passed |
| Logo to home and back keeps the session | Passed |
| Admin: create plot with photos, video, floor plans | Passed |
| Admin: featured add and order reflected on homepage | Passed |
| Admin: all content sections open; Bigha saved and applied | Passed |
| Public: video playback (WebM), unit conversion, PDF and image viewers, enquiry form | Passed |
| Admin: reply with attachments, remove before send, bad type rejected | Passed |
| Mobile 375 px and tablet 768 px: no sideways scroll on pages checked | Passed |

**Not tested:** the Vercel deployment; real Gmail delivery; opening WhatsApp on a phone; playback of a real MP4; Safari, Firefox and physical devices; the sign-in and password-reset screens in the browser (the sign-in API was tested); delete confirmation dialogs and in-browser image replacement; the editor role; the no-database JSON fallback mode; load, speed and penetration testing; `npm audit`.

## 9. Limitations
- Only admin and editor accounts exist; there are no customer or property-owner logins.
- WhatsApp Business API is not integrated. Click-to-chat cannot attach files (links are sent) or confirm delivery.
- Compared with m3mrealty.com, these are not built: blog/news, all-in cost (stamp duty) calculator, consent checkbox, visit time slots (date only).
- A file uploaded but never saved stays in storage.
- The API accepts requests from any origin (access is protected by the token).
- `client/.env` contains a `VITE_WEB3FORMS_ACCESS_KEY`; anything prefixed `VITE_` is visible to visitors, so remove it if unused.
- Deleting a property keeps its enquiries and title, but not the property ID.

## 10. Deployment
1. Back up the database (above).
2. Commit and push; Vercel builds the project. If the API is a separate Vercel project, redeploy **both**.
3. On the API project confirm `DATABASE_URL`, a long random `JWT_SECRET`, `SMTP_*` and `SITE_URL` (plus `PUBLIC_API_URL` if needed). On the website project confirm `VITE_API_URL`.
4. Open `/api/health` and check it reports `"connected": true`.
5. Sign in, upload one photo and one short video, redeploy once, and confirm both still show.
6. Send yourself a test enquiry and reply with an attachment; try the WhatsApp button from a phone.
