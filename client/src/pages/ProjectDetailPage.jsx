import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Check,
  MessageCircle,
  BedDouble,
  IndianRupee,
  Building2,
  MapPin,
  Download,
  PlayCircle,
  X,
  ArrowLeft,
} from 'lucide-react';
import { api, getMediaUrl, trackEvent } from '../utils/api';
import { useSite } from '../context/SiteContext';
import { SeoHead } from '../components/SeoHead';
import { PropertyCard } from '../components/PropertyCard';
import { EnquiryModal } from '../components/EnquiryModal';

export const ProjectDetailPage = () => {
  const { slug } = useParams();
  const { siteContent } = useSite();
  const [property, setProperty] = useState(null);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [lightboxImg, setLightboxImg] = useState('');
  const [floorPlanModalOpen, setFloorPlanModalOpen] = useState(false);

  useEffect(() => {
    let active = true;
    const loadProperty = async () => {
      try {
        setLoading(true);
        const res = await api.get(`/properties/${slug}`);
        if (!active) return;
        setProperty(res.data.property);
        setRelated(res.data.related || []);
        setError('');
        trackEvent('property_view', {
          propertySlug: res.data.property.slug,
          propertyTitle: res.data.property.title,
        });
      } catch (err) {
        if (!active) return;
        setError(err.response?.data?.message || 'Property not found');
      } finally {
        if (active) setLoading(false);
      }
    };
    loadProperty();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 space-y-6">
        <div className="h-80 bg-slate-200 animate-pulse rounded-lg" />
        <div className="h-24 bg-slate-100 animate-pulse rounded-lg" />
      </div>
    );
  }

  if (error || !property) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-24 text-center space-y-4">
        <h1 className="text-2xl font-bold text-[#0B1E4B]">Property Not Found</h1>
        <p className="text-sm text-slate-600">{error}</p>
        <Link
          to="/feature-projects"
          className="inline-flex items-center gap-2 bg-[#F39C12] text-white px-5 py-2.5 rounded text-sm font-semibold"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Feature Projects
        </Link>
      </div>
    );
  }

  const brand = siteContent?.brand || {};
  const waNum = (property.whatsappNumber || brand.whatsappNumber || '919096069560').replace(/[^0-9]/g, '');
  const waMessage = encodeURIComponent(
    `Hello Sunlight Realtors, I am interested in ${property.title} (${property.location}). Please share details and price list.`
  );
  const gallery = property.galleryImages?.length
    ? property.galleryImages
    : [property.coverImage, property.heroBannerImage].filter(Boolean);

  return (
    <>
      <SeoHead
        title={property.seoTitle || `${property.title} | Sunlight Realtors`}
        description={
          property.seoDescription ||
          `${property.title} in ${property.location} — ${property.configuration || property.category} starting ${property.priceDisplay}.`
        }
        path={`/property/${property.slug}`}
        image={property.heroBannerImage || property.coverImage}
        breadcrumbs={[
          { name: 'Home', path: '/' },
          { name: 'Feature Projects', path: '/feature-projects' },
          { name: property.title, path: `/property/${property.slug}` },
        ]}
        schema={{
          '@context': 'https://schema.org',
          '@type': 'Product',
          name: property.title,
          description:
            property.seoDescription || `${property.category} located at ${property.location}`,
          brand: {
            '@type': 'Organization',
            name: property.builder || 'Sunlight Realtors',
          },
          offers: {
            '@type': 'Offer',
            priceCurrency: 'INR',
            availability: 'https://schema.org/InStock',
          },
        }}
      />

      {/* Full-Width Hero Architectural Banner */}
      <section className="relative h-64 sm:h-96 lg:h-[440px] w-full overflow-hidden bg-[#050D24]">
        <img
          src={getMediaUrl(property.heroBannerImage || property.coverImage)}
          alt={property.title}
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#050D24]/70 via-transparent to-black/20" />
      </section>

      {/* Header Strip matching gic-smart-world-Details_page_6 */}
      <section className="bg-white border-b border-slate-200 py-8 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-start sm:items-center gap-5">
            <div className="bg-white border border-slate-200 rounded-md p-2.5 shadow-sm shrink-0 hidden sm:block">
              <img
                src={brand.logoUrl && brand.logoUrl !== '/images/sunlight-logo.svg' ? brand.logoUrl : '/images/sunlight-logo.jpg'}
                alt="Sunlight Realtors"
                className="h-12 w-auto object-contain"
              />
            </div>
            <div>
              <span className="inline-block bg-[#FEF3E2] text-[#F39C12] text-xs font-bold px-2.5 py-0.5 rounded mb-1.5">
                {property.category}
              </span>
              <h1 className="text-2xl sm:text-4xl font-extrabold text-[#0B1E4B] font-heading">
                {property.title}
              </h1>
              <p className="text-sm text-slate-600 flex items-center gap-1.5 mt-1">
                <MapPin className="w-4 h-4 text-[#F39C12] shrink-0" />
                <span>{property.location}</span>
              </p>
              <a
                href={`https://wa.me/${waNum}?text=${waMessage}`}
                target="_blank"
                rel="noreferrer"
                onClick={() =>
                  trackEvent('whatsapp_click', {
                    propertySlug: property.slug,
                    propertyTitle: property.title,
                  })
                }
                className="mt-4 inline-flex items-center gap-2 bg-[#25D366] hover:bg-[#1ebe5d] text-white font-semibold text-sm px-5 py-2.5 rounded shadow transition-colors"
              >
                <MessageCircle className="w-4 h-4 fill-current" />
                <span>WhatsApp</span>
              </a>
            </div>
          </div>

          {/* 3 Cyan Key Specification Columns */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 lg:gap-6 bg-[#F8FAFC] p-5 rounded-lg border border-slate-200">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-cyan-50 text-[#00AEEF] flex items-center justify-center shrink-0">
                <BedDouble className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wide text-slate-500 font-medium">Configuration</p>
                <p className="text-sm font-bold text-[#00AEEF]">
                  {property.configuration || `${property.bedrooms} BHK`}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-cyan-50 text-[#00AEEF] flex items-center justify-center shrink-0">
                <IndianRupee className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wide text-slate-500 font-medium">Starting Price</p>
                <p className="text-sm font-bold text-[#00AEEF]">{property.priceDisplay}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-cyan-50 text-[#00AEEF] flex items-center justify-center shrink-0">
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wide text-slate-500 font-medium">Status</p>
                <p className="text-sm font-bold text-[#00AEEF]">{property.status}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Band 1: Project Overview (White, Image Left + Checklist Right) */}
      {(property.overviewPoints || []).length > 0 && (
        <section className="py-14 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6">
              <img
                src={getMediaUrl(property.overviewImage || property.coverImage)}
                alt={`${property.title} Overview`}
                loading="lazy"
                className="w-full h-72 sm:h-80 object-cover rounded-lg shadow-md"
              />
            </div>
            <div className="lg:col-span-6 space-y-4">
              <h2 className="text-2xl sm:text-3xl font-bold text-[#0B1E4B] font-heading">
                {property.overviewTitle || 'Project Overview'}
              </h2>
              <ul className="space-y-3">
                {property.overviewPoints.map((pt, i) => (
                  <li key={i} className="flex items-start gap-3 text-sm sm:text-[15px] text-slate-700 leading-relaxed">
                    <span className="w-5 h-5 rounded-full bg-[#FEF3E2] text-[#F39C12] flex items-center justify-center shrink-0 mt-0.5">
                      <Check className="w-3.5 h-3.5" strokeWidth={3} />
                    </span>
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      )}

      {/* Band 2: Project Concept (#F4F5F7, Text Left + Image Right) */}
      {(property.conceptDescription || property.conceptTagline) && (
        <section className="py-14 bg-[#F4F5F7]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 space-y-3">
              {property.conceptTagline && (
                <p className="text-xs font-bold uppercase tracking-wider text-[#F39C12]">
                  {property.conceptTagline}
                </p>
              )}
              <h2 className="text-2xl sm:text-3xl font-bold text-[#0B1E4B] font-heading">
                {property.conceptTitle || 'Project Concept'}
              </h2>
              <p className="text-sm sm:text-[15px] text-slate-700 leading-relaxed">
                {property.conceptDescription}
              </p>
            </div>
            <div className="lg:col-span-6">
              <img
                src={getMediaUrl(property.conceptImage || property.coverImage)}
                alt={`${property.title} Concept`}
                loading="lazy"
                className="w-full h-72 sm:h-80 object-cover rounded-lg shadow-md"
              />
            </div>
          </div>
        </section>
      )}

      {/* Band 3: HIGHLIGHTS (White, Image Left + Checklist Right) */}
      {(property.highlights || []).length > 0 && (
        <section className="py-14 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6">
              <img
                src={getMediaUrl(property.highlightsImage || property.heroBannerImage)}
                alt={`${property.title} Highlights`}
                loading="lazy"
                className="w-full h-72 sm:h-80 object-cover rounded-lg shadow-md"
              />
            </div>
            <div className="lg:col-span-6 space-y-4">
              <h2 className="text-2xl sm:text-3xl font-bold text-[#0B1E4B] font-heading">
                {property.highlightsTitle || 'HIGHLIGHTS'}
              </h2>
              <ul className="space-y-3">
                {property.highlights.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-3 text-sm sm:text-[15px] text-slate-700">
                    <span className="w-5 h-5 rounded-full bg-[#FEF3E2] text-[#F39C12] flex items-center justify-center shrink-0 mt-0.5">
                      <Check className="w-3.5 h-3.5" strokeWidth={3} />
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      )}

      {/* Band 4: Location (#F4F5F7, Map Left + Distances Right) */}
      <section className="py-14 bg-[#F4F5F7]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6">
            <div className="bg-white p-2 rounded-lg shadow-md border border-slate-200">
              <iframe
                title={`${property.title} Location Map`}
                src={
                  property.mapEmbedUrl ||
                  `https://maps.google.com/maps?q=${encodeURIComponent(property.location)}&t=&z=13&ie=UTF8&iwloc=&output=embed`
                }
                className="w-full h-72 sm:h-80 rounded border-0"
                loading="lazy"
              />
            </div>
          </div>
          <div className="lg:col-span-6 space-y-4">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0B1E4B] font-heading">
              {property.locationTitle || 'Location'}
            </h2>
            <p className="text-sm text-slate-600 font-medium">{property.location}</p>
            <ul className="space-y-3">
              {(property.locationAdvantages || []).map((adv, idx) => (
                <li key={idx} className="flex items-start gap-3 text-sm sm:text-[15px] text-slate-700">
                  <span className="w-5 h-5 rounded-full bg-[#FEF3E2] text-[#F39C12] flex items-center justify-center shrink-0 mt-0.5">
                    <Check className="w-3.5 h-3.5" strokeWidth={3} />
                  </span>
                  <span>{adv}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Band 5: Development Details (White, List Left + Image Right) */}
      {(property.developmentDetails || []).length > 0 && (
        <section className="py-14 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 space-y-4">
              <h2 className="text-2xl sm:text-3xl font-bold text-[#0B1E4B] font-heading">
                {property.developmentTitle || 'Development Details'}
              </h2>
              <ul className="space-y-3">
                {property.developmentDetails.map((det, idx) => (
                  <li key={idx} className="flex items-start gap-3 text-sm sm:text-[15px] text-slate-700">
                    <span className="w-5 h-5 rounded-full bg-[#FEF3E2] text-[#F39C12] flex items-center justify-center shrink-0 mt-0.5">
                      <Check className="w-3.5 h-3.5" strokeWidth={3} />
                    </span>
                    <span>{det}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="lg:col-span-6">
              <img
                src={getMediaUrl(property.developmentImage || property.coverImage)}
                alt={`${property.title} Development Details`}
                loading="lazy"
                className="w-full h-72 sm:h-80 object-cover rounded-lg shadow-md"
              />
            </div>
          </div>
        </section>
      )}

      {/* Band 6: Sports & Outdoor Amenities (#F4F5F7, Image Left + Checklist Right) */}
      {(property.amenities || []).length > 0 && (
        <section className="py-14 bg-[#F4F5F7]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6">
              <img
                src={getMediaUrl(property.amenitiesImage || property.heroBannerImage)}
                alt={`${property.title} Amenities`}
                loading="lazy"
                className="w-full h-72 sm:h-80 object-cover rounded-lg shadow-md"
              />
            </div>
            <div className="lg:col-span-6 space-y-4">
              <h2 className="text-2xl sm:text-3xl font-bold text-[#0B1E4B] font-heading">
                {property.amenitiesTitle || 'Sports & Outdoor Amenities'}
              </h2>
              <ul className="space-y-3">
                {property.amenities.map((am, idx) => (
                  <li key={idx} className="flex items-start gap-3 text-sm sm:text-[15px] text-slate-700">
                    <span className="w-5 h-5 rounded-full bg-[#FEF3E2] text-[#F39C12] flex items-center justify-center shrink-0 mt-0.5">
                      <Check className="w-3.5 h-3.5" strokeWidth={3} />
                    </span>
                    <span>{am}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      )}

      {/* Band 7: GALLERY & 360 Walkthrough Video */}
      <section className="py-14 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-12">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-center text-[#0B1E4B] font-heading mb-8">
              GALLERY
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {gallery.map((imgUrl, idx) => (
                <button
                  type="button"
                  key={`${imgUrl}-${idx}`}
                  onClick={() => setLightboxImg(getMediaUrl(imgUrl))}
                  className="h-52 rounded-lg overflow-hidden shadow border border-slate-200 group"
                >
                  <img
                    src={getMediaUrl(imgUrl)}
                    alt={`${property.title} Gallery ${idx + 1}`}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                </button>
              ))}
            </div>
          </div>

          <div className="max-w-4xl mx-auto">
            <h2 className="text-2xl sm:text-3xl font-bold text-center text-[#0B1E4B] font-heading mb-6">
              360° Walkthrough Video
            </h2>
            {property.videoWalkthroughUrl ? (
              <div className="aspect-video rounded-xl overflow-hidden shadow-lg border border-slate-200">
                <iframe
                  title={`${property.title} 360 Walkthrough`}
                  src={property.videoWalkthroughUrl}
                  className="w-full h-full"
                  allowFullScreen
                />
              </div>
            ) : (
              <div className="relative h-64 sm:h-80 rounded-xl overflow-hidden shadow-lg bg-[#050D24] flex items-center justify-center">
                <img
                  src={getMediaUrl(property.heroBannerImage || property.coverImage)}
                  alt="360 Walkthrough Preview"
                  className="absolute inset-0 w-full h-full object-cover opacity-55"
                />
                <button
                  type="button"
                  onClick={() => setFloorPlanModalOpen(true)}
                  className="relative z-10 inline-flex items-center gap-2.5 bg-[#F39C12] hover:bg-[#D9820B] text-white font-semibold px-6 py-3.5 rounded-full shadow-xl transition-transform hover:scale-105"
                >
                  <PlayCircle className="w-6 h-6" />
                  <span>Request Live Virtual Walkthrough</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Band 8: Dark Navy Download Floor Plan Banner */}
      <section className="relative py-16 bg-[#0B1E4B] overflow-hidden text-white">
        <img
          src={getMediaUrl(property.floorPlanPreviewImage || '/images/floorplan-preview.svg')}
          alt="Floor Plan Preview"
          className="absolute inset-0 w-full h-full object-cover opacity-25 blur-[2px]"
        />
        <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 text-center space-y-5">
          <h2 className="text-2xl sm:text-4xl font-bold font-heading">Download Floor Plan</h2>
          <p className="text-sm sm:text-base text-slate-200 max-w-xl mx-auto">
            Get detailed unit floor plans, carpet area dimensions, and updated payment plans for{' '}
            <strong className="text-[#F39C12]">{property.title}</strong>.
          </p>
          <button
            type="button"
            onClick={() => setFloorPlanModalOpen(true)}
            className="inline-flex items-center gap-2 bg-[#F39C12] hover:bg-[#D9820B] text-white font-bold text-sm px-7 py-3.5 rounded shadow-lg transition-all"
          >
            <Download className="w-4 h-4" />
            <span>Download Floor Plan</span>
          </button>
        </div>
      </section>

      {/* Band 9: Properties You May Like */}
      {related.length > 0 && (
        <section className="py-16 bg-[#F8F9FA]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0B1E4B] font-heading mb-8">
              Properties You May Like
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {related.map((item) => (
                <PropertyCard key={item._id} property={item} showStatusBadge />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Lightbox */}
      {lightboxImg && (
        <div
          onClick={() => setLightboxImg('')}
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
        >
          <button
            type="button"
            onClick={() => setLightboxImg('')}
            className="absolute top-5 right-5 text-white bg-black/50 p-2 rounded-full"
          >
            <X className="w-6 h-6" />
          </button>
          <img src={lightboxImg} alt="Full View" className="max-w-full max-h-[85vh] rounded shadow-2xl" />
        </div>
      )}

      {/* Floor Plan / Brochure Modal */}
      <EnquiryModal
        isOpen={floorPlanModalOpen}
        onClose={() => setFloorPlanModalOpen(false)}
        property={property}
        source="Floor Plan Download"
      />
    </>
  );
};
