import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { getMediaUrl } from '../../utils/api';

export const Lightbox = ({ images, start, title, onClose }) => {
  const [index, setIndex] = useState(start);
  const [touchX, setTouchX] = useState(null);
  const closeButton = useRef(null);
  const move = (step) => setIndex((i) => (i + step + images.length) % images.length);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') move(-1);
      if (e.key === 'ArrowRight') move(1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // The page behind must not scroll while a picture is open.
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeButton.current?.focus();
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  // Fetch the neighbours so the next picture appears at once.
  useEffect(() => {
    [1, -1].forEach((step) => {
      new Image().src = getMediaUrl(images[(index + step + images.length) % images.length]);
    });
  }, [index, images]);

  const arrow = 'absolute top-1/2 -translate-y-1/2 text-white bg-black/50 hover:bg-[#F39C12] p-2 rounded-full';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${title} pictures`}
      className="fixed inset-0 z-[60] bg-black/95 flex items-center justify-center p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
      onTouchStart={(e) => setTouchX(e.touches[0].clientX)}
      onTouchEnd={(e) => {
        const delta = e.changedTouches[0].clientX - (touchX ?? e.changedTouches[0].clientX);
        if (Math.abs(delta) > 50) move(delta > 0 ? -1 : 1);
      }}
    >
      <button type="button" ref={closeButton} onClick={onClose} aria-label="Close gallery" className="absolute z-10 top-5 right-5 text-white bg-black/50 p-2 rounded-full">
        <X className="w-6 h-6" />
      </button>
      <img
        src={getMediaUrl(images[index])}
        alt={`${title} ${index + 1}`}
        className="max-w-full max-h-[85dvh] object-contain rounded shadow-2xl"
      />
      {images.length > 1 && (
        <>
          <button type="button" onClick={() => move(-1)} aria-label="Previous image" className={`${arrow} left-3`}>
            <ChevronLeft className="w-6 h-6" />
          </button>
          <button type="button" onClick={() => move(1)} aria-label="Next image" className={`${arrow} right-3`}>
            <ChevronRight className="w-6 h-6" />
          </button>
          <span className="absolute bottom-4 inset-x-0 text-center text-xs text-white/80">
            {index + 1} / {images.length}
          </span>
        </>
      )}
    </div>
  );
};
