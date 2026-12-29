import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Loader2, Search, Trash2 } from 'lucide-react';
import { hasPosition, isEmbeddable, parseCoordinates } from '../../utils/map';
import { api } from '../../utils/api';
import { Labeled, inputClass } from './fields';

// OpenStreetMap tiles and its Nominatim address search: no API key or billing account.
const GEOCODER = 'https://nominatim.openstreetmap.org';
const DEFAULT_CENTER = [28.4595, 77.0266]; // Gurugram
const pinIcon = L.divIcon({
  className: '',
  iconSize: [30, 42],
  iconAnchor: [15, 42],
  html: '<svg width="30" height="42" viewBox="0 0 30 42"><path d="M15 1C7.3 1 1 7.2 1 14.8 1 25 15 41 15 41s14-16 14-26.2C29 7.2 22.7 1 15 1z" fill="#F39C12" stroke="#0B1E4B" stroke-width="2"/><circle cx="15" cy="15" r="5" fill="#fff"/></svg>',
});

const geocode = async (path) => {
  const res = await fetch(`${GEOCODER}/${path}`, {
    headers: { Accept: 'application/json' },
    referrerPolicy: 'strict-origin-when-cross-origin',
  });
  if (!res.ok) throw new Error('Search failed');
  return res.json();
};

const round = (n) => Math.round(n * 1e6) / 1e6;

export default function MapPicker({ latitude, longitude, address, fallbackQuery, link, onChange }) {
  const container = useRef(null);
  const map = useRef(null);
  const marker = useRef(null);
  const latest = useRef(0);
  const change = useRef(onChange);
  change.current = onChange;
  const [tiles, setTiles] = useState('loading');
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [linkNote, setLinkNote] = useState('');
  const linkRequest = useRef(0);
  const linkTimer = useRef(null);
  const pinned = hasPosition(latitude, longitude);

  // Saves the point at once, then fills in its address when the lookup answers.
  const select = async (lat, lng, label) => {
    const request = ++latest.current;
    setMessage('');
    change.current({ latitude: round(lat), longitude: round(lng), ...(label !== undefined && { mapAddress: label }) });
    if (label !== undefined) return;
    try {
      const found = await geocode(`reverse?format=jsonv2&lat=${lat}&lon=${lng}`);
      if (request === latest.current) change.current({ mapAddress: found.display_name || '' });
    } catch {
      if (request === latest.current) setMessage('Position saved. The address could not be looked up, so type it below.');
    }
  };
  const selectRef = useRef(select);
  selectRef.current = select;

  useEffect(() => {
    const instance = L.map(container.current, { scrollWheelZoom: false }).setView(
      pinned ? [Number(latitude), Number(longitude)] : DEFAULT_CENTER,
      pinned ? 16 : 11
    );
    let loaded = 0;
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      referrerPolicy: 'strict-origin-when-cross-origin',
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors',
    })
      .on('tileload', () => {
        loaded += 1;
        setTiles('ready');
      })
      .on('tileerror', () => !loaded && setTiles('failed'))
      .addTo(instance);
    instance.on('click', (e) => selectRef.current(e.latlng.lat, e.latlng.wrap().lng));
    map.current = instance;
    // The form section may be collapsed or resized; tiles are only right once the map knows its size.
    const resize = new ResizeObserver(() => instance.invalidateSize());
    resize.observe(container.current);
    return () => {
      resize.disconnect();
      instance.remove();
      map.current = null;
      marker.current = null;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!map.current) return;
    if (!pinned) {
      marker.current?.remove();
      marker.current = null;
      return;
    }
    const point = [Number(latitude), Number(longitude)];
    if (Math.abs(point[0]) > 90 || Math.abs(point[1]) > 180) return;
    if (!marker.current) {
      marker.current = L.marker(point, { icon: pinIcon, draggable: true, title: 'Drag to adjust' }).addTo(map.current);
      marker.current.on('dragend', () => {
        const at = marker.current.getLatLng().wrap();
        selectRef.current(at.lat, at.lng);
      });
    } else marker.current.setLatLng(point);
    if (!map.current.getBounds().contains(point)) map.current.panTo(point);
  }, [latitude, longitude, pinned]);

  const goTo = (lat, lng, label) => {
    map.current?.setView([lat, lng], 16);
    setResults([]);
    select(lat, lng, label);
  };

  const locate = async (url) => (await api.get('/maps/resolve', { params: { url } })).data.location;

  // Moves the pin to wherever the pasted Google Maps link points.
  const followLink = async (url, request) => {
    setLinkNote('Finding the location in this link...');
    try {
      const found = await locate(url);
      if (request !== linkRequest.current) return;
      if (found?.latitude !== undefined) {
        goTo(found.latitude, found.longitude);
        setLinkNote('The pin is now at the location in your link. Save the property to keep it.');
      } else if (found?.query) {
        latest.current += 1;
        change.current({ latitude: '', longitude: '', mapAddress: '' });
        setLinkNote(`This link names a place without an exact position. The property page will show "${found.query}".`);
      } else setLinkNote('No location was found in this link. Open the place in Google Maps, press Share and copy that link.');
    } catch {
      if (request === linkRequest.current) setLinkNote('The link could not be checked just now. Save the property and the link will still be used.');
    }
  };

  const onLink = (value) => {
    // A pasted <iframe> snippet: keep only its address.
    const url = (/<iframe[^>]*\ssrc=["']([^"']+)["']/i.exec(value)?.[1] || value).replace(/&amp;/g, '&').trim();
    onChange({ mapEmbedUrl: url });
    const request = ++linkRequest.current;
    clearTimeout(linkTimer.current);
    setLinkNote('');
    if (/^https?:\/\/\S+$/i.test(url)) linkTimer.current = setTimeout(() => followLink(url, request), 500);
  };

  // A saved share link without a pin: show where it points as soon as the section opens.
  useEffect(() => {
    if (!pinned && link && !isEmbeddable(link)) followLink(link, ++linkRequest.current);
    return () => clearTimeout(linkTimer.current);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const search = async () => {
    const value = (query || fallbackQuery || '').trim();
    if (!value) return setMessage('Type a place, sector or address to search.');
    setMessage('');
    setResults([]);
    const coordinates = parseCoordinates(value);
    if (coordinates) return goTo(coordinates.latitude, coordinates.longitude);
    if (/^https?:\/\//i.test(value)) return onLink(value);
    setBusy(true);
    try {
      const found = await geocode(`search?format=jsonv2&limit=6&countrycodes=in&q=${encodeURIComponent(value)}`);
      setResults(found);
      if (!found.length) setMessage('No place found. Try a shorter name, or click the spot on the map.');
    } catch {
      setMessage('Search is not available right now. Click the spot on the map, or enter the coordinates.');
    } finally {
      setBusy(false);
    }
    return undefined;
  };

  return (
    <div className="space-y-3">
      <Labeled label="Google Maps link" help="Paste the link from Google Maps (Share). The map shows that location.">
        <input value={link || ''} onChange={(e) => onLink(e.target.value)} placeholder="https://maps.app.goo.gl/..." className={inputClass} />
      </Labeled>
      {linkNote && <p role="status" className="text-[11px] text-slate-600">{linkNote}</p>}
      <span className="block text-xs font-semibold text-slate-700">Map position</span>
      <div className="flex gap-2">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            // Enter searches; it must not save the whole property.
            if (e.key === 'Enter') {
              e.preventDefault();
              search();
            }
          }}
          placeholder={fallbackQuery ? `Search, e.g. ${fallbackQuery}` : 'Search a place, sector or address'}
          aria-label="Search location"
          className={inputClass}
        />
        <button type="button" onClick={search} disabled={busy} className="inline-flex items-center gap-1.5 bg-[#0B1E4B] text-white text-xs font-semibold px-3 py-2 rounded disabled:opacity-60">
          {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />} Search
        </button>
      </div>

      {results.length > 0 && (
        <ul className="border border-slate-200 rounded divide-y divide-slate-100 max-h-44 overflow-y-auto">
          {results.map((r) => (
            <li key={r.place_id}>
              <button type="button" onClick={() => goTo(Number(r.lat), Number(r.lon), r.display_name)} className="w-full text-left px-3 py-2 text-xs hover:bg-[#FDF6EB]">
                {r.display_name}
              </button>
            </li>
          ))}
        </ul>
      )}
      {message && <p role="alert" className="text-[11px] text-red-600">{message}</p>}

      <div className="relative isolate">
        <div ref={container} className="h-72 sm:h-80 w-full rounded border border-slate-300 bg-slate-100" />
        {tiles !== 'ready' && (
          <div role="status" className="absolute inset-0 z-[1000] pointer-events-none flex flex-col items-center justify-center gap-2 text-xs text-slate-600 text-center p-4">
            {tiles === 'loading' ? (
              <>
                <Loader2 className="w-6 h-6 animate-spin text-[#F39C12]" /> Loading map...
              </>
            ) : (
              'The map could not load. Check your connection, or enter the latitude and longitude below.'
            )}
          </div>
        )}
      </div>
      <p className="text-[11px] text-slate-500">Click the map to place the pin, or drag the pin to adjust it. Save the property to keep it.</p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Labeled label="Latitude">
          <input type="number" step="any" min="-90" max="90" value={latitude ?? ''} onChange={(e) => onChange({ latitude: e.target.value })} className={inputClass} />
        </Labeled>
        <Labeled label="Longitude">
          <input type="number" step="any" min="-180" max="180" value={longitude ?? ''} onChange={(e) => onChange({ longitude: e.target.value })} className={inputClass} />
        </Labeled>
      </div>
      <Labeled label="Map address" help="Shown under the location on the property page.">
        <input value={address || ''} onChange={(e) => onChange({ mapAddress: e.target.value })} className={inputClass} />
      </Labeled>
      {(pinned || latitude || longitude) && (
        <button
          type="button"
          onClick={() => {
            latest.current += 1;
            onChange({ latitude: '', longitude: '', mapAddress: '' });
          }}
          className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-600"
        >
          <Trash2 className="w-3 h-3" /> Remove pin
        </button>
      )}
    </div>
  );
}
