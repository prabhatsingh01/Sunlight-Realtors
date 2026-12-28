import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, BedDouble, Bath, Car, Heart, ArrowLeftRight, Calendar, Mail } from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { getMediaUrl } from '../utils/api';
import { isPlot, plotDisplay } from '../utils/units';
import { UnitSelect } from './UnitSelect';

export const PropertyCard = ({ property, showStatusBadge = false }) => {
  const { wishlist, toggleWishlist, compareList, toggleCompare, areaUnit, siteContent } = useSite();
  const plot = isPlot(property.category) ? plotDisplay(property, areaUnit, siteContent?.measurement) : null;
  const isWishlisted = wishlist.includes(property._id);
  const isCompared = compareList.includes(property._id);

  return (
    <article className="bg-white rounded-md border border-[#E5E7EB] shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden flex flex-col group">
      {/* Image Header */}
      <div className="relative h-56 overflow-hidden bg-slate-200">
        <Link to={`/property/${property.slug}`} className="block w-full h-full">
          <img
            src={getMediaUrl(property.coverImage || property.galleryImages?.[0])}
            alt={`${property.title} — ${property.location}`}
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        </Link>

        {/* Bottom Price Scrim */}
        <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/80 via-black/35 to-transparent pointer-events-none" />

        {/* Top-Right Orange Category Badge */}
        <span className="absolute top-3 right-3 bg-[#F39C12] text-white text-[11px] font-semibold px-2.5 py-1 rounded shadow">
          {property.category}
        </span>

        {/* Optional Status Badge (visible on Detail page "Properties You May Like") */}
        {showStatusBadge && property.status && (
          <span className="absolute top-3 left-3 bg-[#10B981] text-white text-[10px] font-bold uppercase tracking-wide px-2.5 py-1 rounded shadow">
            {property.status}
          </span>
        )}

        {/* Bottom-Left Price */}
        <div className="absolute bottom-3 left-3 right-20">
          <p className="text-white font-bold text-lg sm:text-xl leading-tight drop-shadow">
            {property.priceDisplay}
          </p>
        </div>

        {/* Bottom-Right Wishlist & Compare Square Buttons */}
        <div className="absolute bottom-3 right-3 flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => toggleWishlist(property._id)}
            aria-label={`Save ${property.title} to wishlist`}
            title={isWishlisted ? 'Saved to Wishlist' : 'Save to Wishlist'}
            className={`w-7 h-7 rounded flex items-center justify-center border transition-colors ${
              isWishlisted
                ? 'bg-[#F39C12] border-[#F39C12] text-white'
                : 'bg-black/45 border-white/60 text-white hover:bg-[#F39C12] hover:border-[#F39C12]'
            }`}
          >
            <Heart className={`w-3.5 h-3.5 ${isWishlisted ? 'fill-current' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => toggleCompare(property._id)}
            aria-label={`Compare ${property.title}`}
            title={isCompared ? 'Added to Compare' : 'Compare Property'}
            className={`w-7 h-7 rounded flex items-center justify-center border transition-colors ${
              isCompared
                ? 'bg-[#0B1E4B] border-[#0B1E4B] text-white'
                : 'bg-black/45 border-white/60 text-white hover:bg-[#0B1E4B]'
            }`}
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Card Body */}
      <div className="p-4 flex-1 flex flex-col">
        <Link to={`/property/${property.slug}`}>
          <h3 className="text-[#0B1E4B] font-bold text-[16px] hover:text-[#F39C12] transition-colors line-clamp-1 font-heading">
            {property.title}
          </h3>
        </Link>
        <p className="mt-1.5 text-xs text-slate-600 flex items-center gap-1.5 line-clamp-1">
          <MapPin className="w-3.5 h-3.5 text-[#F39C12] shrink-0" />
          <span>{property.location}</span>
        </p>

        {/* Plots show their size; other listings show rooms and parking */}
        {plot ? (
          <div className="mt-4 bg-[#F8F9FA] border border-slate-100 rounded grid grid-cols-2 divide-x divide-slate-200 py-2.5 text-center">
            <div className="px-1">
              <span className="block text-[11px] text-slate-500">Plot Size</span>
              <span className="mt-1 block text-xs font-semibold text-[#0B1E4B]">{plot.size || 'On request'}</span>
            </div>
            <div className="px-1">
              <span className="block text-[11px] text-slate-500">Measurement Unit</span>
              <UnitSelect value={plot.unit} className="mt-0.5" />
            </div>
          </div>
        ) : (
        <div className="mt-4 bg-[#F8F9FA] border border-slate-100 rounded grid grid-cols-3 divide-x divide-slate-200 py-2.5 text-center">
          <div className="px-1">
            <span className="block text-[11px] text-slate-500">Bedrooms</span>
            <span className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-[#0B1E4B]">
              <BedDouble className="w-3.5 h-3.5 text-slate-500" />
              {property.bedrooms || 'NA'}
            </span>
          </div>
          <div className="px-1">
            <span className="block text-[11px] text-slate-500">Bathrooms</span>
            <span className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-[#0B1E4B]">
              <Bath className="w-3.5 h-3.5 text-slate-500" />
              {property.bathrooms || 'NA'}
            </span>
          </div>
          <div className="px-1">
            <span className="block text-[11px] text-slate-500">Parking</span>
            <span className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-[#0B1E4B]">
              <Car className="w-3.5 h-3.5 text-slate-500" />
              {property.parking || 'NA'}
            </span>
          </div>
        </div>
        )}
      </div>

      {/* Card Footer */}
      <div className="px-4 py-2.5 border-t border-slate-100 bg-white flex items-center justify-between text-[11px] text-slate-500">
        <span className="inline-flex items-center gap-1 truncate max-w-[58%]">
          <Mail className="w-3 h-3 text-[#F39C12] shrink-0" />
          <span className="truncate">{property.agentEmail || 'sunlightrealtors@gmail.com'}</span>
        </span>
        <span className="inline-flex items-center gap-1 shrink-0">
          <Calendar className="w-3 h-3 text-slate-400" />
          <span>{property.publishedDate || 'January 2026'}</span>
        </span>
      </div>
    </article>
  );
};
