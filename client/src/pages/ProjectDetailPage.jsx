import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Check,
  BedDouble,
  IndianRupee,
  Building2,
  MapPin,
  Download,
  PlayCircle,
  ArrowLeft,
  Phone,
  CalendarDays,
  Ruler,
  Navigation,
  FileText,
} from 'lucide-react';
import { WhatsAppIcon } from '../components/WhatsAppIcon';
import { api, getMediaUrl, trackEvent } from '../utils/api';
import { useSite } from '../context/SiteContext';
import { getLogoUrl } from '../utils/brand';
import { SeoHead } from '../components/SeoHead';
import { PropertyCard } from '../components/PropertyCard';
import { EnquiryModal } from '../components/EnquiryModal';
import { Lightbox } from '../components/property/Lightbox';
import { VideoGrid } from '../components/property/Videos';
import { FloorPlans } from '../components/property/FloorPlans';
import { EmiCalculator } from '../components/property/EmiCalculator';
import { FaqList } from '../components/Faq';
import { UnitSelect } from '../components/UnitSelect';
import { MapEmbed } from '../components/MapEmbed';
import { hasPosition, mapSources } from '../utils/map';
import { useLinkLocation } from '../utils/useLinkLocation';
import { isPlot, plotDisplay } from '../utils/units';

export const ProjectDetailPage = () => {
  const { slug } = useParams();
  const { siteContent, areaUnit } = useSite();
  const [property, setProperty] = useState(null);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [lightbox, setLightbox] = useState(null);
  const [modal, setModal] = useState(null);
  const linked = useLinkLocation(property?.mapEmbedUrl, hasPosition(property?.latitude, property?.longitude));

  useEffect(() => {
    setModal(null);
    setLightbox(null);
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
  const waNum = (property.whatsappNumber || brand.whatsappNumber || '918210025303').replace(/[^0-9]/g, '');
  const text = siteContent?.pageText || {};
  const waMessage = encodeURIComponent(
    (siteContent?.enquiryForm?.whatsappTemplate || 'I am interested in {property} ({location}).')
      .replaceAll('{property}', property.title)
      .replaceAll('{location}', property.location)
  );
  // The cover (primary) image leads the gallery.
  const gallery = [...new Set([property.coverImage, ...(property.galleryImages || [])].filter(Boolean))];
  const plot = isPlot(property.category) ? plotDisplay(property, areaUnit, siteContent?.measurement) : null;
  const map = mapSources({
    latitude: property.latitude,
    longitude: property.longitude,
    embedUrl: property.mapEmbedUrl,
    query: property.location,
    linked,
  });
  const videos = property.videos?.length
    ? property.videos
    : property.videoWalkthroughUrl
    ? [{ url: property.videoWalkthroughUrl, title: '', poster: '' }]
    : [];
  const floorPlans = property.floorPlans || [];
  const priceList = property.priceList || [];
  const faqs = property.faqs || [];
  const hasOverview = (property.overviewPoints || []).length > 0;
  const hasAmenities = (property.amenities || []).length > 0;
  const sections = [
    ['overview', 'Overview', hasOverview],
    ['price-list', text.priceListHeading || 'Price List', priceList.length],
    ['amenities', 'Amenities', hasAmenities],
    ['location', 'Location', true],
    ['gallery', 'Gallery', gallery.length],
    ['videos', 'Videos', videos.length],
    ['floor-plans', 'Floor Plans', floorPlans.length],
    ['faqs', 'FAQs', faqs.length],
  ].filter(([, , show]) => show);
  const trackWhatsapp = () =>
    trackEvent('whatsapp_click', { propertySlug: property.slug, propertyTitle: property.title });
  const action = 'inline-flex items-center gap-2 font-semibold text-sm px-5 py-2.5 rounded shadow transition-colors';

  return (
    <>
      <SeoHead
        title={property.seoTitle || `${property.title} | Sunlight Realtors`}
        description={
          property.seoDescription ||
          `${property.title} in ${property.location} — ${plot?.size ? `${property.category}, ${plot.text},` : property.configuration || property.category} starting ${property.priceDisplay}.`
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
          fetchPriority="high"
          decoding="async"
          className="w-full h-full object-contain"
        />
      </section>

      {/* Header Strip matching gic-smart-world-Details_page_6 */}
      <section className="bg-white border-b border-slate-200 py-8 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col xl:flex-row xl:items-center justify-between gap-6">
          <div className="flex items-start sm:items-center gap-5">
            <div className="bg-white border border-slate-200 rounded-md p-2.5 shadow-sm shrink-0 hidden sm:block">
              <img
                src={getLogoUrl(brand.logoUrl)}
                alt="Sunlight Realtors"
                className="h-20 w-auto object-contain"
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
              {property.reraNumber && <p className="text-xs text-slate-500 mt-1">RERA: {property.reraNumber}</p>}
              <div className="mt-4 flex flex-wrap gap-2">
                <a
                  href={`https://wa.me/${waNum}?text=${waMessage}`}
                  target="_blank"
                  rel="noreferrer"
                  onClick={trackWhatsapp}
                  className={`${action} bg-[#25D366] hover:bg-[#1ebe5d] text-white`}
                >
                  <WhatsAppIcon className="w-4 h-4" />
                  <span>WhatsApp</span>
                </a>
                <button type="button" onClick={() => setModal('enquiry')} className={`${action} bg-[#F39C12] hover:bg-[#D9820B] text-white`}>
                  <Phone className="w-4 h-4" /> Enquire Now
                </button>
                <button type="button" onClick={() => setModal('visit')} className={`${action} bg-[#0B1E4B] hover:bg-[#162F6A] text-white`}>
                  <CalendarDays className="w-4 h-4" /> Book Site Visit
                </button>
                {videos.length > 0 && (
                  <a href="#videos" className={`${action} border border-[#0B1E4B] text-[#0B1E4B] hover:bg-slate-100`}>
                    <PlayCircle className="w-4 h-4" /> Watch Video
                  </a>
                )}
              </div>
            </div>
          </div>

          {/* 3 Cyan Key Specification Columns */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 lg:gap-6 bg-[#F8FAFC] p-5 rounded-lg border border-slate-200">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-cyan-50 text-[#00AEEF] flex items-center justify-center shrink-0">
                {plot ? <Ruler className="w-5 h-5" /> : <BedDouble className="w-5 h-5" />}
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wide text-slate-500 font-medium">
                  {plot ? 'Plot Size' : 'Configuration'}
                </p>
                <p className="text-sm font-bold text-[#00AEEF]">
                  {plot ? plot.text : property.configuration || `${property.bedrooms} BHK`}
                </p>
                {plot?.size && <UnitSelect value={plot.unit} className="mt-1" />}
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

      {/* Jump links to the sections below */}
      <nav aria-label="Property sections" className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex gap-5 overflow-x-auto">
          {sections.map(([id, label]) => (
            <a key={id} href={`#${id}`} className="py-3 text-sm font-semibold text-[#0B1E4B] hover:text-[#F39C12] whitespace-nowrap">
              {label}
            </a>
          ))}
        </div>
      </nav>

      {/* Band 1: Project Overview (White, Image Left + Checklist Right) */}
      {hasOverview && (
        <section id="overview" className="py-14 bg-white scroll-mt-24">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6">
              <img
                src={getMediaUrl(property.overviewImage || property.coverImage)}
                alt={`${property.title} Overview`}
                loading="lazy"
                decoding="async"
                className="w-full h-72 sm:h-80 object-contain bg-slate-100 rounded-lg shadow-md"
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
                decoding="async"
                className="w-full h-72 sm:h-80 object-contain bg-slate-100 rounded-lg shadow-md"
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
                decoding="async"
                className="w-full h-72 sm:h-80 object-contain bg-slate-100 rounded-lg shadow-md"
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

      {priceList.length > 0 && (
        <section id="price-list" className="py-14 bg-white scroll-mt-24">
          <div className="max-w-4xl mx-auto px-4 sm:px-6">
            <h2 className="text-2xl sm:text-3xl font-bold text-center text-[#0B1E4B] font-heading mb-6">
              {text.priceListHeading || 'Price List'}
            </h2>
            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#0B1E4B] text-white">
                  <tr>
                    <th className="py-3 px-4">Unit</th>
                    <th className="py-3 px-4">Size</th>
                    <th className="py-3 px-4">Price</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {priceList.map((row, i) => (
                    <tr key={i}>
                      <td className="py-3 px-4 font-semibold text-[#0B1E4B]">{row.unit}</td>
                      <td className="py-3 px-4">{row.size}</td>
                      <td className="py-3 px-4 text-[#F39C12] font-semibold">{row.price}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* Band 4: Location (#F4F5F7, Map Left + Distances Right) */}
      <section id="location" className="py-14 bg-[#F4F5F7] scroll-mt-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6">
            <div className="bg-white p-2 rounded-lg shadow-md border border-slate-200">
              <MapEmbed title={`${property.title} Location Map`} src={map.src} link={map.link} />
            </div>
          </div>
          <div className="lg:col-span-6 space-y-4">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0B1E4B] font-heading">
              {property.locationTitle || 'Location'}
            </h2>
            <p className="text-sm text-slate-600 font-medium">{property.location}</p>
            {property.mapAddress && <p className="text-xs text-slate-500">{property.mapAddress}</p>}
            <a
              href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(map.destination)}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#F39C12] hover:text-[#0B1E4B]"
            >
              <Navigation className="w-4 h-4" /> Get Directions
            </a>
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
                decoding="async"
                className="w-full h-72 sm:h-80 object-contain bg-slate-100 rounded-lg shadow-md"
              />
            </div>
          </div>
        </section>
      )}

      {/* Band 6: Sports & Outdoor Amenities (#F4F5F7, Image Left + Checklist Right) */}
      {hasAmenities && (
        <section id="amenities" className="py-14 bg-[#F4F5F7] scroll-mt-24">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6">
              <img
                src={getMediaUrl(property.amenitiesImage || property.heroBannerImage)}
                alt={`${property.title} Amenities`}
                loading="lazy"
                decoding="async"
                className="w-full h-72 sm:h-80 object-contain bg-slate-100 rounded-lg shadow-md"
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

      {/* Band 7: Gallery and walkthrough videos */}
      <section id="gallery" className="py-14 bg-white scroll-mt-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-12">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-center text-[#0B1E4B] font-heading mb-8">
              {text.galleryHeading || 'GALLERY'}
            </h2>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              {gallery.map((imgUrl, idx) => (
                <button
                  type="button"
                  key={`${imgUrl}-${idx}`}
                  onClick={() => setLightbox(idx)}
                  aria-label={`View picture ${idx + 1} of ${gallery.length} full screen`}
                  className="aspect-[4/3] rounded-lg overflow-hidden shadow border border-slate-200 bg-slate-100 group hover:border-[#F39C12]"
                >
                  <img
                    src={getMediaUrl(imgUrl)}
                    alt={`${property.title} Gallery ${idx + 1}`}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-contain"
                  />
                </button>
              ))}
            </div>
          </div>

          <div id="videos" className="max-w-4xl mx-auto scroll-mt-28">
            <h2 className="text-2xl sm:text-3xl font-bold text-center text-[#0B1E4B] font-heading mb-6">
              {text.videoHeading || '360° Walkthrough Video'}
            </h2>
            {videos.length > 0 ? (
              <VideoGrid videos={videos} fallbackPoster={property.heroBannerImage || property.coverImage} />
            ) : (
              <div className="relative h-64 sm:h-80 rounded-xl overflow-hidden shadow-lg bg-[#050D24] flex items-center justify-center">
                <img
                  src={getMediaUrl(property.heroBannerImage || property.coverImage)}
                  alt="360 Walkthrough Preview"
                  className="absolute inset-0 w-full h-full object-cover opacity-55"
                />
                <button
                  type="button"
                  onClick={() => setModal('visit')}
                  className="relative z-10 inline-flex items-center gap-2.5 bg-[#F39C12] hover:bg-[#D9820B] text-white font-semibold px-6 py-3.5 rounded-full shadow-xl transition-transform hover:scale-105"
                >
                  <PlayCircle className="w-6 h-6" />
                  <span>{text.videoRequestLabel || 'Request Live Virtual Walkthrough'}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {floorPlans.length > 0 && (
        <section id="floor-plans" className="py-14 bg-[#F4F5F7] scroll-mt-24">
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <h2 className="text-2xl sm:text-3xl font-bold text-center text-[#0B1E4B] font-heading mb-8">
              {text.floorPlanHeading || 'Floor Plans'}
            </h2>
            <FloorPlans plans={floorPlans} />
          </div>
        </section>
      )}

      {/* Band 8: Dark Navy Download Floor Plan Banner */}
      <section className="relative py-16 bg-[#0B1E4B] overflow-hidden text-white">
        <img
          src={getMediaUrl(property.floorPlanPreviewImage || '/images/floorplan-preview.svg')}
          alt="Floor Plan Preview"
          className="absolute inset-0 w-full h-full object-cover opacity-25 blur-[2px]"
        />
        <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 text-center space-y-5">
          <h2 className="text-2xl sm:text-4xl font-bold font-heading">{text.downloadHeading || 'Download Floor Plan'}</h2>
          <p className="text-sm sm:text-base text-slate-200 max-w-xl mx-auto">
            {text.downloadText || 'Get detailed unit floor plans and updated payment plans for'}{' '}
            <strong className="text-[#F39C12]">{property.title}</strong>.
          </p>
          <button
            type="button"
            onClick={() => setModal('floorplan')}
            className="inline-flex items-center gap-2 bg-[#F39C12] hover:bg-[#D9820B] text-white font-bold text-sm px-7 py-3.5 rounded shadow-lg transition-all"
          >
            {property.floorPlanBrochureUrl ? <FileText className="w-4 h-4" /> : <Download className="w-4 h-4" />}
            <span>{text.downloadButton || 'Download Floor Plan'}</span>
          </button>
        </div>
      </section>

      <section className="py-14 bg-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-12">
          {property.priceNumericLakhs > 0 && (
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-center text-[#0B1E4B] font-heading mb-6">
                {text.emiHeading || 'EMI Calculator'}
              </h2>
              <EmiCalculator key={property._id} priceLakhs={property.priceNumericLakhs} />
            </div>
          )}
          {faqs.length > 0 && (
            <div id="faqs" className="scroll-mt-24">
              <h2 className="text-2xl sm:text-3xl font-bold text-center text-[#0B1E4B] font-heading mb-6">
                {text.faqHeading || 'Frequently Asked Questions'}
              </h2>
              <FaqList items={faqs} />
            </div>
          )}
        </div>
      </section>

      {/* Band 9: Properties You May Like */}
      {related.length > 0 && (
        <section className="py-16 bg-[#F8F9FA]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0B1E4B] font-heading mb-8">
              {text.relatedHeading || 'Properties You May Like'}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {related.map((item) => (
                <PropertyCard key={item._id} property={item} showStatusBadge />
              ))}
            </div>
          </div>
        </section>
      )}

      {lightbox !== null && (
        <Lightbox images={gallery} start={lightbox} title={property.title} onClose={() => setLightbox(null)} />
      )}

      <EnquiryModal
        isOpen={modal !== null}
        mode={modal || 'floorplan'}
        onClose={() => setModal(null)}
        property={property}
        source={{ floorplan: 'Floor Plan Download', enquiry: 'Property Page', visit: 'Site Visit Request' }[modal]}
      />
    </>
  );
};
