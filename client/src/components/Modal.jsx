import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

// Overlay shared by dialogs: closes on Escape or a click outside, and stops the page scrolling behind.
export const Modal = ({ title, onClose, children, className = 'max-w-2xl', bodyClassName = '' }) => {
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && close.current();
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-3 sm:p-4"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`bg-white rounded-lg w-full max-h-[92vh] flex flex-col shadow-2xl overflow-hidden ${className}`}
      >
        <div className="bg-[#0B1E4B] text-white px-5 py-3 flex items-center justify-between gap-3 border-b-4 border-[#F39C12]">
          <h3 className="font-bold font-heading text-sm sm:text-base truncate">{title}</h3>
          <button type="button" onClick={onClose} aria-label="Close" className="shrink-0 text-slate-300 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className={`overflow-auto min-h-0 ${bodyClassName}`}>{children}</div>
      </div>
    </div>
  );
};
