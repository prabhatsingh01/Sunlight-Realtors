const embed = (q, zoom = 15) => `https://maps.google.com/maps?q=${encodeURIComponent(q)}&t=&z=${zoom}&ie=UTF8&iwloc=&output=embed`;

const hasNumber = (v) => v !== null && v !== undefined && v !== '' && Number.isFinite(Number(v));
export const hasPosition = (lat, lng) => hasNumber(lat) && hasNumber(lng);

// Google refuses to be framed unless the address is an embed one, so a pasted share link
// (maps.app.goo.gl, google.com/maps/place/...) would leave an empty box.
export const isEmbeddable = (url) => {
  try {
    const u = new URL(url);
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return false;
    if (/(^|\.)goo\.gl$/.test(u.hostname)) return false;
    if (/(^|\.)google\.[a-z.]+$/.test(u.hostname)) {
      return u.pathname.includes('/embed') || u.searchParams.get('output') === 'embed';
    }
    return true;
  } catch {
    return false;
  }
};

// A bare sector name can match a village in another state, so say where the listings are.
const inRegion = (query) =>
  /haryana|india|delhi|noida|rajasthan|punjab|uttar pradesh|\b\d{6}\b/i.test(query) ? query : `${query}, Haryana, India`;

// The exact pin wins, then the Google link (embed or share), then a search for the location text.
// `linked` is what a share link points to (see useLinkLocation); undefined while still looking.
export const mapSources = ({ latitude, longitude, embedUrl, query, linked }) => {
  const at = hasPosition(latitude, longitude) ? { latitude, longitude } : linked;
  if (at && hasPosition(at.latitude, at.longitude)) {
    const point = `${Number(at.latitude)},${Number(at.longitude)}`;
    return {
      src: embed(point),
      link: `https://www.google.com/maps/search/?api=1&query=${point}`,
      destination: point,
    };
  }
  const usable = Boolean(embedUrl) && isEmbeddable(embedUrl);
  const place = linked?.query || inRegion(query);
  let src = usable ? embedUrl : embed(place, linked?.query ? 15 : 13);
  if (!usable && linked === undefined && embedUrl) src = '';
  return {
    src,
    link: embedUrl && !usable ? embedUrl : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place)}`,
    destination: place,
  };
};

// Reads coordinates from "28.24, 77.06" or from a full Google Maps address.
export const parseCoordinates = (value) => {
  const text = String(value || '').trim();
  const match =
    /!3d(-?\d+\.?\d*)!4d(-?\d+\.?\d*)/.exec(text) ||
    /[?&](?:q|query|ll)=(-?\d+\.\d+)(?:,|%2C)\s*\+?(-?\d+\.\d+)/i.exec(text) ||
    /@(-?\d+\.\d+),(-?\d+\.\d+)/.exec(text) ||
    /^(-?\d+\.?\d*)\s*[,\s]\s*(-?\d+\.?\d*)$/.exec(text);
  if (!match) return null;
  const latitude = Number(match[1]);
  const longitude = Number(match[2]);
  return Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180 ? { latitude, longitude } : null;
};
