import React, { useEffect, useRef, useState } from 'react';
import { Loader2, MapPin } from 'lucide-react';

const TIMEOUT_MS = 15000;

// A Google map frame that loads when scrolled near, shows progress and never stays blank.
export const MapEmbed = ({ src, link, title, className = 'h-72 sm:h-80' }) => {
  const box = useRef(null);
  const [near, setNear] = useState(false);
  const [state, setState] = useState('loading');

  useEffect(() => {
    if (!('IntersectionObserver' in window)) {
      setNear(true);
      return undefined;
    }
    const watcher = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setNear(true);
          watcher.disconnect();
        }
      },
      { rootMargin: '300px' }
    );
    watcher.observe(box.current);
    return () => watcher.disconnect();
  }, []);

  useEffect(() => {
    setState(navigator.onLine === false ? 'failed' : 'loading');
  }, [src]);

  useEffect(() => {
    if (!near || state !== 'loading') return undefined;
    const timer = setTimeout(() => setState('failed'), TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [near, state]);

  return (
    <div ref={box} className={`relative w-full bg-slate-100 ${className}`}>
      {near && src && (
        <iframe
          key={src}
          title={title}
          src={src}
          onLoad={() => setState('ready')}
          referrerPolicy="strict-origin-when-cross-origin"
          className="absolute inset-0 w-full h-full border-0"
          allowFullScreen
        />
      )}
      {state !== 'ready' && (
        <div
          role="status"
          className={`absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-100 text-center p-4 text-sm text-slate-600 ${state === 'loading' ? 'pointer-events-none' : ''}`}
        >
          {state === 'loading' ? (
            <>
              <Loader2 className="w-7 h-7 animate-spin text-[#F39C12]" />
              <span>Loading map...</span>
            </>
          ) : (
            <>
              <MapPin className="w-7 h-7 text-[#F39C12]" />
              <span>The map could not load. Check your connection.</span>
              <a href={link} target="_blank" rel="noreferrer" className="font-semibold text-[#0B1E4B] underline">
                Open in Google Maps
              </a>
            </>
          )}
        </div>
      )}
    </div>
  );
};
