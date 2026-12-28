import React, { useState } from 'react';
import { FileText, ZoomIn, ZoomOut, ExternalLink } from 'lucide-react';
import { getMediaUrl } from '../../utils/api';
import { Modal } from '../Modal';

const ZoomableImage = ({ src, alt }) => {
  const [zoom, setZoom] = useState(1);
  const change = (step) => setZoom((z) => Math.min(4, Math.max(1, z + step)));
  const button = 'p-2 rounded border border-slate-300 bg-white hover:bg-[#FDF6EB] disabled:opacity-40';

  return (
    <>
      <div className="flex items-center justify-center gap-3 py-2 border-b border-slate-200 bg-slate-50">
        <button type="button" onClick={() => change(-0.5)} disabled={zoom === 1} aria-label="Zoom out" className={button}>
          <ZoomOut className="w-4 h-4" />
        </button>
        <span className="text-xs font-semibold w-12 text-center">{Math.round(zoom * 100)}%</span>
        <button type="button" onClick={() => change(0.5)} disabled={zoom === 4} aria-label="Zoom in" className={button}>
          <ZoomIn className="w-4 h-4" />
        </button>
      </div>
      {/* When zoomed the image is wider than the box, which scrolls by mouse or touch. */}
      <div className="overflow-auto h-[65vh] bg-slate-100">
        <img
          src={src}
          alt={alt}
          onClick={() => setZoom((z) => (z === 1 ? 2 : 1))}
          style={{ width: `${zoom * 100}%`, maxWidth: 'none' }}
          className={`mx-auto ${zoom === 1 ? 'h-full object-contain cursor-zoom-in' : 'h-auto cursor-zoom-out'}`}
        />
      </div>
    </>
  );
};

export const FloorPlans = ({ plans }) => {
  const [active, setActive] = useState(null);

  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {plans.map((plan, i) => (
          <button
            type="button"
            key={`${plan.url}-${i}`}
            onClick={() => setActive(plan)}
            className="text-left bg-white rounded-lg border border-slate-200 shadow-sm hover:shadow-lg transition-shadow overflow-hidden"
          >
            <div className="h-48 bg-slate-100 flex items-center justify-center">
              {plan.type === 'pdf' ? (
                <span className="flex flex-col items-center gap-2 text-[#0B1E4B]">
                  <FileText className="w-12 h-12 text-[#F39C12]" />
                  <span className="text-xs font-semibold">View PDF</span>
                </span>
              ) : (
                <img src={getMediaUrl(plan.url)} alt={plan.title || 'Floor plan'} loading="lazy" className="w-full h-full object-contain" />
              )}
            </div>
            <div className="p-4 border-t border-slate-100">
              <p className="font-bold text-sm text-[#0B1E4B]">{plan.title || `Floor Plan ${i + 1}`}</p>
              {plan.description && <p className="text-xs text-slate-600 mt-1">{plan.description}</p>}
            </div>
          </button>
        ))}
      </div>

      {active && (
        <Modal title={active.title || 'Floor Plan'} onClose={() => setActive(null)} className="max-w-5xl">
          {active.type === 'pdf' ? (
            <div>
              <div className="flex justify-end p-2 border-b border-slate-200 bg-slate-50">
                <a
                  href={getMediaUrl(active.url)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B1E4B] hover:text-[#F39C12]"
                >
                  <ExternalLink className="w-4 h-4" /> Open PDF in a new tab
                </a>
              </div>
              <iframe title={active.title || 'Floor plan PDF'} src={getMediaUrl(active.url)} className="w-full h-[68vh] border-0" />
            </div>
          ) : (
            <ZoomableImage src={getMediaUrl(active.url)} alt={active.title || 'Floor plan'} />
          )}
          {active.description && <p className="p-4 text-xs text-slate-600">{active.description}</p>}
        </Modal>
      )}
    </>
  );
};
