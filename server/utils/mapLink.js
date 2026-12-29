// Turns any Google Maps link (share, place, directions, search or embed) into the location it points to.

// Only Google's own map addresses are ever requested, so a pasted link cannot reach other servers.
const isGoogleMapsUrl = (value) => {
  try {
    const { protocol, hostname, pathname, port } = new URL(value);
    if ((protocol !== 'https:' && protocol !== 'http:') || port) return false;
    if (hostname === 'maps.app.goo.gl') return true;
    if (hostname === 'goo.gl' || hostname === 'g.co') return pathname.startsWith('/maps') || pathname.startsWith('/kgs');
    if (/^maps\.google\.(com|[a-z]{2}|com?\.[a-z]{2})$/.test(hostname)) return true;
    return /^(www\.)?google\.(com|[a-z]{2}|com?\.[a-z]{2})$/.test(hostname) && pathname.startsWith('/maps');
  } catch {
    return false;
  }
};

const point = (latitude, longitude) => {
  const lat = Number(latitude);
  const lng = Number(longitude);
  return Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { latitude: lat, longitude: lng } : null;
};

const NUMBER = '(-?\\d+(?:\\.\\d+)?)';
const PAIR = new RegExp(`^\\s*(?:loc:)?${NUMBER}\\s*,[\\s+]*${NUMBER}\\s*$`);
const pair = (text) => {
  const match = PAIR.exec(text || '');
  return match ? point(match[1], match[2]) : null;
};

const lastMatch = (text, pattern) => [...text.matchAll(pattern)].pop();
const decode = (text) => {
  try {
    return decodeURIComponent(text.replace(/\+/g, ' '));
  } catch {
    return text;
  }
};

// The location written in a full Google Maps address: coordinates, else the place text, else null.
const locationFrom = (value) => {
  const u = new URL(value);
  const full = `${u.pathname}${u.search}`;
  const segments = u.pathname.split('/').filter(Boolean).map(decode);
  const params = ['destination', 'daddr', 'q', 'query', 'll'].map((k) => u.searchParams.get(k)).filter(Boolean);

  // Directions: the property is where the route ends, not where it starts or where the screen is centred.
  if (segments[1] === 'dir') {
    const stop = lastMatch(full, new RegExp(`!1d${NUMBER}!2d${NUMBER}`, 'g'));
    if (stop) return point(stop[2], stop[1]);
    const end = params[0] || segments.slice(2).filter((s) => !s.startsWith('@') && !s.startsWith('data=')).pop();
    return pair(end) || (end ? { query: end } : null);
  }

  const marker = lastMatch(full, new RegExp(`!3d${NUMBER}!4d${NUMBER}`, 'g'));
  if (marker) return point(marker[1], marker[2]);
  const framed = new RegExp(`!2d${NUMBER}!3d${NUMBER}`).exec(u.searchParams.get('pb') || '');
  if (framed) return point(framed[2], framed[1]);

  const named = segments[1] === 'place' || segments[1] === 'search' ? segments[2] : '';
  const centre = new RegExp(`@${NUMBER},${NUMBER}`).exec(u.pathname);
  const exact = params.map(pair).find(Boolean) || pair(named);
  if (exact) return exact;
  if (centre) return point(centre[1], centre[2]);
  const words = params[0] || (named && !named.startsWith('@') ? named : '');
  return words ? { query: words } : null;
};

const cache = new Map();

// Short links only say where they lead by redirecting, so follow them (Google addresses only).
const resolveMapLink = async (value) => {
  const link = String(value || '').trim();
  if (!isGoogleMapsUrl(link)) return null;
  if (cache.has(link)) return cache.get(link);

  let current = link;
  let location = null;
  try {
    for (let hop = 0; hop < 5 && current; hop += 1) {
      const { hostname, pathname } = new URL(current);
      const short = /(^|\.)goo\.gl$/.test(hostname) || hostname === 'g.co';
      if (!short) location = locationFrom(current);
      if (location || (!short && !pathname.startsWith('/maps'))) break;
      const res = await fetch(current, { redirect: 'manual', signal: AbortSignal.timeout(5000) });
      res.body?.cancel();
      const next = res.headers.get('location');
      if (!next) break;
      current = new URL(next, current).href;
      // Some countries are sent through a consent page that carries the real address along.
      if (new URL(current).hostname === 'consent.google.com') current = new URL(current).searchParams.get('continue');
      if (!isGoogleMapsUrl(current)) break;
    }
  } catch (error) {
    console.error('[Map link]', error.message);
    return null;
  }

  if (location) {
    if (cache.size >= 500) cache.clear();
    cache.set(link, location);
  }
  return location;
};

// A newly pasted link moves the pin to its location, unless the admin also moved the pin by hand.
const applyMapLink = async (data, before = {}) => {
  if (!data.mapEmbedUrl || data.mapEmbedUrl === before.mapEmbedUrl) return data;
  const same = (key) => (data[key] ?? null) === null || data[key] === before[key];
  if (!same('latitude') || !same('longitude')) return data;
  const location = await resolveMapLink(data.mapEmbedUrl);
  if (!location) return data;
  data.latitude = location.latitude ?? null;
  data.longitude = location.longitude ?? null;
  return data;
};

module.exports = { isGoogleMapsUrl, locationFrom, resolveMapLink, applyMapLink };
