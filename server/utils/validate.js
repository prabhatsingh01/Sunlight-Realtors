const PLOT_UNITS = ['sqft', 'sqyd', 'sqm', 'acre', 'hectare', 'bigha'];

const badRequest = (message) => Object.assign(new Error(message), { status: 400 });

const slugify = (str) =>
  String(str || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

// Relative paths and ordinary web/mail/phone links only (no javascript: or data: URLs).
const isSafeUrl = (value) => {
  const v = String(value || '').trim();
  if (!v) return true;
  if (v.startsWith('/')) return !v.startsWith('//');
  return /^(https?:\/\/|mailto:|tel:)/i.test(v);
};

const isEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || '').trim());

// Returns digits with country code (India assumed for 10-digit numbers), or null when unusable.
const normalizePhone = (value) => {
  const raw = String(value || '').trim();
  if (!/^\+?[\d\s().-]+$/.test(raw)) return null;
  let digits = raw.replace(/\D/g, '');
  if (!raw.startsWith('+')) {
    if (digits.startsWith('00')) digits = digits.slice(2);
    else {
      if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
      if (digits.length === 10) digits = `91${digits}`;
    }
  }
  if (digits.startsWith('91') && !/^91[6-9]\d{9}$/.test(digits)) return null;
  return digits.length >= 11 && digits.length <= 15 ? digits : null;
};

const text = (value, max = 500) => String(value ?? '').trim().slice(0, max);

const url = (value, label) => {
  const v = text(value, 2000);
  if (!isSafeUrl(v)) throw badRequest(`${label} must be an uploaded file or a link starting with http:// or https://`);
  return v;
};

const list = (value, label) => {
  if (!Array.isArray(value)) throw badRequest(`${label} must be a list`);
  if (value.length > 100) throw badRequest(`${label} has too many entries`);
  return value;
};

const URL_FIELDS = [
  'coverImage', 'heroBannerImage', 'videoWalkthroughUrl', 'floorPlanPreviewImage', 'floorPlanBrochureUrl',
  'overviewImage', 'conceptImage', 'highlightsImage', 'mapEmbedUrl', 'developmentImage', 'amenitiesImage',
];
const PLOT_FIELDS = { plotSize: 'Minimum plot size', plotSizeMax: 'Maximum plot size' };

// Admins often paste Google's whole <iframe ...> snippet; only its address is wanted.
const embedSrc = (value) => {
  const src = /<iframe[^>]*\ssrc=["']([^"']+)["']/i.exec(String(value || ''));
  return src ? src[1].replace(/&amp;/g, '&') : value;
};

// A plot range needs a minimum, and the maximum may not be below it.
const checkPlotRange = (data, before = {}) => {
  if (data.plotSize === undefined && data.plotSizeMax === undefined) return data;
  const min = data.plotSize === undefined ? before.plotSize : data.plotSize;
  const max = data.plotSizeMax === undefined ? before.plotSizeMax : data.plotSizeMax;
  if (max === null || max === undefined) return data;
  if (min === null || min === undefined) throw badRequest('Enter the minimum plot size as well as the maximum');
  if (max < min) throw badRequest('Maximum plot size cannot be smaller than the minimum');
  if (max === min) data.plotSizeMax = null;
  return data;
};

// Both coordinates, or neither.
const cleanPosition = (data) => {
  if (data.latitude === undefined && data.longitude === undefined) return;
  const blank = (v) => v === '' || v === null || v === undefined;
  if (blank(data.latitude) && blank(data.longitude)) {
    data.latitude = null;
    data.longitude = null;
    return;
  }
  const latitude = Number(data.latitude);
  const longitude = Number(data.longitude);
  if (blank(data.latitude) || blank(data.longitude) || !(Math.abs(latitude) <= 90) || !(Math.abs(longitude) <= 180)) {
    throw badRequest('Choose a valid map position (latitude -90 to 90, longitude -180 to 180)');
  }
  data.latitude = latitude;
  data.longitude = longitude;
};
const LINE_FIELDS = ['overviewPoints', 'highlights', 'locationAdvantages', 'developmentDetails', 'amenities'];
const SERVER_FIELDS = ['_id', 'id', 'viewsCount', 'enquiriesCount', 'featured', 'featuredOrder', 'featuredVisible', 'createdAt', 'updatedAt'];
const REQUIRED = { title: 'Title', category: 'Category', priceDisplay: 'Price', location: 'Location' };

// Validates and tidies an admin's property payload. `partial` allows updates of only some fields.
const cleanProperty = (body, { partial = false } = {}) => {
  const data = { ...body };
  SERVER_FIELDS.forEach((key) => delete data[key]);

  for (const [key, label] of Object.entries(REQUIRED)) {
    if (partial && data[key] === undefined) continue;
    data[key] = text(data[key], 200);
    if (!data[key]) throw badRequest(`${label} is required`);
  }

  if (data.slug !== undefined) {
    data.slug = slugify(data.slug);
    if (!data.slug) delete data.slug;
  }

  if (data.priceNumericLakhs !== undefined) {
    const price = Number(data.priceNumericLakhs || 0);
    if (!Number.isFinite(price) || price < 0) throw badRequest('Base price must be zero or more');
    data.priceNumericLakhs = price;
  }

  if (data.mapEmbedUrl !== undefined) data.mapEmbedUrl = embedSrc(data.mapEmbedUrl);
  if (data.mapAddress !== undefined) data.mapAddress = text(data.mapAddress, 500);
  cleanPosition(data);

  URL_FIELDS.forEach((key) => {
    if (data[key] !== undefined) data[key] = url(data[key], key);
  });

  if (data.galleryImages !== undefined) {
    data.galleryImages = list(data.galleryImages, 'Gallery').map((v) => url(v, 'Gallery image')).filter(Boolean);
  }

  LINE_FIELDS.forEach((key) => {
    if (data[key] !== undefined) data[key] = list(data[key], key).map((v) => text(v, 500)).filter(Boolean);
  });

  if (data.videos !== undefined) {
    data.videos = list(data.videos, 'Videos')
      .map((v) => ({ url: url(v?.url, 'Video'), title: text(v?.title, 150), poster: url(v?.poster, 'Video thumbnail') }))
      .filter((v) => v.url);
  }

  if (data.floorPlans !== undefined) {
    data.floorPlans = list(data.floorPlans, 'Floor plans')
      .map((f) => ({
        url: url(f?.url, 'Floor plan'),
        type: f?.type === 'pdf' ? 'pdf' : 'image',
        title: text(f?.title, 150),
        description: text(f?.description, 1000),
      }))
      .filter((f) => f.url);
  }

  if (data.priceList !== undefined) {
    data.priceList = list(data.priceList, 'Price list')
      .map((r) => ({ unit: text(r?.unit, 100), size: text(r?.size, 100), price: text(r?.price, 100) }))
      .filter((r) => r.unit || r.size || r.price);
  }

  if (data.faqs !== undefined) {
    data.faqs = list(data.faqs, 'FAQs')
      .map((f) => ({ question: text(f?.question, 300), answer: text(f?.answer, 2000) }))
      .filter((f) => f.question && f.answer);
  }

  for (const [key, label] of Object.entries(PLOT_FIELDS)) {
    if (data[key] === undefined) continue;
    if (data[key] === '' || data[key] === null) data[key] = null;
    else {
      const size = Number(data[key]);
      if (!Number.isFinite(size) || size <= 0) throw badRequest(`${label} must be a positive number`);
      data[key] = size;
    }
  }
  if (!partial) checkPlotRange(data);
  if (data.plotUnit !== undefined && !PLOT_UNITS.includes(data.plotUnit)) {
    throw badRequest('Choose a valid plot measurement unit');
  }
  if (data.published !== undefined) data.published = data.published === true || data.published === 'true';

  return data;
};

module.exports = { PLOT_UNITS, badRequest, slugify, isSafeUrl, isEmail, normalizePhone, text, cleanProperty, checkPlotRange, embedSrc };
