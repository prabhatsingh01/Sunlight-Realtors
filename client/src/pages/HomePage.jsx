import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Target,
  Trophy,
  HeartHandshake,
  CheckCircle2,
  Play,
  Star,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Search,
} from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { SeoHead } from '../components/SeoHead';
import { PropertyCard } from '../components/PropertyCard';
import { getMediaUrl, trackEvent } from '../utils/api';
import { Modal } from '../components/Modal';
import { FaqList } from '../components/Faq';
import { toEmbedUrl } from '../components/property/Videos';

const PILLAR_ICONS = {
  target: Target,
  trophy: Trophy,
  'heart-handshake': HeartHandshake,
};

// Admin-managed banners rotate; with none published the single hero below is shown.
const useSlides = (slides) => {
  const [index, setIndex] = useState(0);
  const count = slides.length;
  useEffect(() => {
    if (count < 2) return undefined;
    const timer = setTimeout(() => setIndex((i) => (i + 1) % count), 6000);
    return () => clearTimeout(timer);
  }, [index, count]);
  const current = count ? index % count : 0;
  return { current, go: (i) => setIndex((i + count) % count) };
};

const PropertySearch = ({ properties, categories, heading }) => {
  const navigate = useNavigate();
  const [query, setQuery] = useState({ search: '', category: '', location: '', maxPrice: '' });
  const locations = [...new Set(properties.map((p) => p.location).filter(Boolean))].sort();
  const set = (key) => (e) => setQuery({ ...query, [key]: e.target.value });
  const submit = (e) => {
    e.preventDefault();
    const params = new URLSearchParams(Object.entries(query).filter(([, v]) => v));
    navigate(`/all-projects?${params}`);
  };
  const control = 'w-full px-3 py-2.5 bg-white border border-slate-300 rounded text-sm focus:outline-none focus:border-[#0B1E4B]';

  return (
    <section className="pt-10 bg-white">
      <form onSubmit={submit} role="search" className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="bg-[#F8F9FA] border border-slate-200 rounded-lg p-4 shadow-sm">
          <h2 className="text-base font-bold text-[#0B1E4B] font-heading mb-3">{heading}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <input value={query.search} onChange={set('search')} placeholder="Project, sector or builder" aria-label="Search" className={control} />
            <select value={query.category} onChange={set('category')} aria-label="Property type" className={control}>
              <option value="">All Property Types</option>
              {categories.map((c) => <option key={c.slug || c.name} value={c.name}>{c.name}</option>)}
            </select>
            <select value={query.location} onChange={set('location')} aria-label="Location" className={control}>
              <option value="">All Locations</option>
              {locations.map((l) => <option key={l}>{l}</option>)}
            </select>
            <select value={query.maxPrice} onChange={set('maxPrice')} aria-label="Budget" className={control}>
              <option value="">Any Budget</option>
              <option value="150">Up to ₹1.50 Cr</option>
              <option value="200">Up to ₹2.00 Cr</option>
              <option value="250">Up to ₹2.50 Cr</option>
              <option value="350">Up to ₹3.50 Cr</option>
            </select>
            <button type="submit" className="inline-flex items-center justify-center gap-2 bg-[#F39C12] hover:bg-[#D9820B] text-white font-semibold text-sm px-5 py-2.5 rounded">
              <Search className="w-4 h-4" /> Search
            </button>
          </div>
        </div>
      </form>
    </section>
  );
};

export const HomePage = ({ isAboutPage = false }) => {
  const { siteContent, properties } = useSite();
  const [videoOpen, setVideoOpen] = useState(false);

  useEffect(() => {
    trackEvent('page_view');
  }, [isAboutPage]);

  const baseHero = siteContent?.homeHero || {};
  const slides = !isAboutPage ? (baseHero.slides || []).filter((s) => s.image) : [];
  const slider = useSlides(slides);
  const slide = slides[slider.current];
  const hero = slide ? { ...slide, backgroundImage: slide.image } : baseHero;
  const text = siteContent?.pageText || {};
  const services = siteContent?.services || {};
  const faqs = siteContent?.faqSection?.items || [];
  const categories = siteContent?.categories || [];
  const pillars = siteContent?.pillars || [];
  const dreams = siteContent?.buildingDreams || {};
  const why = siteContent?.whyChooseUs || {};
  const feedback = siteContent?.feedbackSection || {};
  // Exactly the projects the admin chose, in the admin's order.
  const featuredProps = (properties || [])
    .filter((p) => p.featured && p.featuredVisible !== false)
    .sort((a, b) => (a.featuredOrder || 0) - (b.featuredOrder || 0))
    .slice(0, siteContent?.featuredSettings?.maxItems || 6);

  return (
    <>
      <SeoHead
        title={
          isAboutPage
            ? 'About Us | Sunlight Realtors — Trusted Real Estate Since 2008'
            : 'Sunlight Realtors — We Deliver Promises | Verified Properties in Gurugram & Sohna'
        }
        description={
          hero.description ||
          'We are Sunlight Realtors — helping clients buy, sell, and rent verified residential and commercial properties in Gurugram & Sohna since 2008.'
        }
        path={isAboutPage ? '/about-us' : '/'}
        image={hero.backgroundImage || '/images/hero-home.jpg'}
        breadcrumbs={
          isAboutPage
            ? [
                { name: 'Home', path: '/' },
                { name: 'About Us', path: '/about-us' },
              ]
            : [{ name: 'Home', path: '/' }]
        }
      />

      {/* Hero Section */}
      <section className="relative min-h-[520px] sm:min-h-[560px] flex items-center justify-center text-center text-white overflow-hidden">
        <img
          src={getMediaUrl(hero.backgroundImage || '/images/hero-home.jpg')}
          alt="Sunlight Realtors Luxury Estates"
          fetchPriority="high"
          decoding="async"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-[#050D24]/70" />

        {slides.length > 1 && (
          <>
            {[[-1, ChevronLeft, 'left-3', 'Previous banner'], [1, ChevronRight, 'right-3', 'Next banner']].map(([step, Icon, side, label]) => (
              <button
                key={label}
                type="button"
                aria-label={label}
                onClick={() => slider.go(slider.current + step)}
                className={`absolute z-20 top-1/2 -translate-y-1/2 ${side} hidden sm:flex p-2 rounded-full bg-black/40 hover:bg-[#F39C12]`}
              >
                <Icon className="w-6 h-6" />
              </button>
            ))}
            <div className="absolute z-20 bottom-24 inset-x-0 flex justify-center gap-2">
              {slides.map((s, i) => (
                <button
                  key={`${s.image}-${i}`}
                  type="button"
                  aria-label={`Show banner ${i + 1}`}
                  onClick={() => slider.go(i)}
                  className={`w-2.5 h-2.5 rounded-full ${i === slider.current ? 'bg-[#F39C12]' : 'bg-white/60'}`}
                />
              ))}
            </div>
          </>
        )}

        <div className="relative z-10 max-w-3xl mx-auto px-4 sm:px-6 pt-10 pb-24">
          <h1 className="text-3xl sm:text-5xl font-bold text-[#F39C12] tracking-tight font-heading drop-shadow">
            {hero.heading || 'We Are Sunlight Realtors'}
          </h1>
          <p className="mt-4 text-sm sm:text-base text-slate-100 leading-relaxed max-w-2xl mx-auto">
            {hero.description}
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <Link
              to={hero.primaryCtaLink || '/feature-projects'}
              className="bg-[#F39C12] hover:bg-[#D9820B] text-white font-semibold text-sm px-7 py-3.5 rounded shadow-lg transition-all"
            >
              {hero.primaryCtaText || 'Discover More'}
            </Link>
            <Link
              to={hero.secondaryCtaLink || '/contact-us'}
              className="bg-white/10 hover:bg-white hover:text-[#0B1E4B] border border-white text-white font-semibold text-sm px-7 py-3.5 rounded backdrop-blur-sm transition-all"
            >
              {hero.secondaryCtaText || 'Contact Us Now'}
            </Link>
          </div>
        </div>
      </section>

      {/* 3 Floating Overlapping Vision / Goals / Mission Cards */}
      {pillars.length > 0 && (
        <section className="relative z-20 -mt-16 sm:-mt-20 px-4 sm:px-6">
          <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-6">
            {pillars.map((item) => {
              const IconComp = PILLAR_ICONS[item.icon] || Target;
              return (
                <div
                  key={item.id || item.title}
                  className="bg-white rounded-md border border-slate-100 shadow-xl p-7 text-center hover:-translate-y-1 transition-transform"
                >
                  <div className="w-16 h-16 mx-auto rounded-full bg-[#FEF3E2] flex items-center justify-center text-[#F39C12] mb-4">
                    <IconComp className="w-8 h-8" strokeWidth={1.8} />
                  </div>
                  <h2 className="text-xl font-bold text-[#0B1E4B] font-heading">{item.title}</h2>
                  <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">{item.description}</p>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {!isAboutPage && (
        <PropertySearch properties={properties || []} categories={categories} heading={text.searchHeading || 'Find your property'} />
      )}

      {/* Building Dreams Into Reality Since 2008 */}
      <section className="py-16 sm:py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6">
            <h2 className="text-2xl sm:text-4xl font-bold text-[#0B1E4B] leading-tight font-heading">
              {dreams.heading || 'Building Dreams Into Reality Since 2008'}
            </h2>
            <p className="mt-4 text-sm sm:text-[15px] text-slate-600 leading-relaxed">
              {dreams.description}
            </p>
            <div className="mt-7 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {(dreams.highlights || []).map((bullet) => (
                <div key={bullet} className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-5 h-5 text-[#F39C12] shrink-0 mt-0.5" />
                  <span className="text-sm font-medium text-[#0B1E4B]">{bullet}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Right 4-Photo Architectural Collage */}
          <div className="lg:col-span-6">
            <div className="bg-[#F7F7F7] p-4 sm:p-5 rounded-lg border border-slate-200 grid grid-cols-2 gap-3 sm:gap-4 shadow-sm">
              {(dreams.collageImages || [
                '/images/builder-floors.jpg',
                '/images/hero-home.jpg',
                '/images/gic-township.jpg',
                '/images/commercial-hub.jpg',
              ])
                .slice(0, 4)
                .map((imgUrl, idx) => (
                  <div
                    key={`${imgUrl}-${idx}`}
                    className={`overflow-hidden rounded-md bg-slate-200 ${
                      idx === 1 || idx === 2 ? 'h-44 sm:h-52' : 'h-40 sm:h-48'
                    }`}
                  >
                    <img
                      src={getMediaUrl(imgUrl)}
                      alt={`Sunlight Realtors Showcase ${idx + 1}`}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                    />
                  </div>
                ))}
            </div>
          </div>
        </div>
      </section>

      {/* Why Choose Us + Orange Stats Bar */}
      <section className="relative py-16 sm:py-20 overflow-hidden">
        <img
          src={getMediaUrl(why.backgroundImage || '/images/commercial-hub.jpg')}
          alt="Why Choose Sunlight Realtors"
          loading="lazy"
          decoding="async"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-[#0B1E4B]/80 backdrop-blur-[1px]" />

        <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6">
          <div className="bg-white/95 rounded-lg shadow-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12">
            {/* Left Evening Showcase Image with Cream/Orange Play Button */}
            <div className="lg:col-span-6 relative min-h-[280px] sm:min-h-[340px]">
              <img
                src={getMediaUrl(why.showcaseImage || '/images/commercial-hub.jpg')}
                alt="Why Choose Us Showcase"
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => setVideoOpen(true)}
                aria-label="Play Sunlight Realtors Overview"
                className="absolute inset-0 m-auto w-16 h-16 rounded-full bg-[#FDF6EB] text-[#F39C12] hover:bg-[#F39C12] hover:text-white shadow-xl flex items-center justify-center transition-all ring-8 ring-[#F39C12]/30"
              >
                <Play className="w-7 h-7 fill-current ml-0.5" />
              </button>
            </div>

            {/* Right Text Panel */}
            <div className="lg:col-span-6 p-8 sm:p-10 flex flex-col justify-center bg-white">
              <h2 className="text-2xl sm:text-3xl font-bold text-[#0B1E4B] font-heading">
                {why.heading || 'Why Choose Us'}
              </h2>
              <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed">
                {why.description}
              </p>
              <div className="mt-6">
                <Link
                  to={why.ctaLink || '/contact-us'}
                  className="inline-block border-2 border-[#0B1E4B] text-[#0B1E4B] hover:bg-[#0B1E4B] hover:text-white font-semibold text-sm px-6 py-3 rounded transition-colors"
                >
                  {why.ctaText || 'Contact Us Today'}
                </Link>
              </div>
            </div>
          </div>

          {/* Bottom 3-Column Orange Stats Bar */}
          <div className="mt-6 bg-orange-dots rounded-lg shadow-xl text-white grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-white/25">
            {(why.stats || []).map((stat, idx) => (
              <div key={`${stat.label}-${idx}`} className="py-7 px-6 text-center">
                <p className="text-3xl sm:text-4xl font-extrabold font-heading tracking-tight">
                  {stat.value}
                </p>
                <p className="mt-1.5 text-sm font-medium text-white/95">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Highlighted Feature Projects Strip (links seamlessly to full catalog) */}
      {!isAboutPage && featuredProps.length > 0 && (
        <section className="py-16 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <div>
                <h2 className="text-2xl sm:text-3xl font-bold text-[#0B1E4B] font-heading">
                  {siteContent?.featuredSettings?.heading || text.featuredHeading || 'Featured Projects'}
                </h2>
                <p className="mt-3 text-sm text-slate-600">{text.featuredSubtitle}</p>
              </div>
              <Link
                to="/all-projects"
                className="inline-flex items-center gap-2 text-sm font-semibold text-[#F39C12] hover:text-[#0B1E4B]"
              >
                <span>View All Projects ({properties.length})</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {featuredProps.map((prop) => (
                <PropertyCard key={prop._id} property={prop} />
              ))}
            </div>
          </div>
        </section>
      )}

      {(services.items || []).length > 0 && (
        <section className="py-16 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <div className="text-center max-w-2xl mx-auto mb-10">
              <h2 className="text-2xl sm:text-3xl font-bold text-[#0B1E4B] font-heading">{services.heading}</h2>
              {services.subtitle && <p className="mt-3 text-sm text-slate-600">{services.subtitle}</p>}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {services.items.map((item, i) => (
                <div key={`${item.title}-${i}`} className="bg-white rounded-md border border-slate-100 shadow-lg overflow-hidden">
                  {item.image && <img src={getMediaUrl(item.image)} alt={item.title} loading="lazy" className="w-full h-40 object-cover" />}
                  <div className="p-6">
                    <h3 className="text-lg font-bold text-[#0B1E4B] font-heading">{item.title}</h3>
                    <p className="mt-2 text-sm text-slate-600 leading-relaxed">{item.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {faqs.length > 0 && (
        <section className="py-16 bg-[#F8F9FA]">
          <div className="max-w-4xl mx-auto px-4 sm:px-6">
            <h2 className="text-2xl sm:text-3xl font-bold text-center text-[#0B1E4B] font-heading mb-8">
              {text.faqHeading || 'Frequently Asked Questions'}
            </h2>
            <FaqList items={faqs} />
          </div>
        </section>
      )}

      {/* Clients Feedback Cream Section */}
      <section className="bg-cream-pattern py-16 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-2xl sm:text-4xl font-bold text-[#0B1E4B] font-heading">
              {feedback.heading || 'Clients Feedback'}
            </h2>
            <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed">
              {feedback.subtitle}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {(feedback.reviews || []).map((rev, idx) => (
              <div
                key={`${rev.name}-${idx}`}
                className="bg-white rounded-lg p-6 shadow-sm border border-[#F39C12]/15 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-1 text-[#F39C12]">
                      {Array.from({ length: rev.rating || 5 }).map((_, starIdx) => (
                        <Star key={starIdx} className="w-4 h-4 fill-current" />
                      ))}
                    </div>
                    <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                      Google Verified
                    </span>
                  </div>
                  <p className="text-sm text-slate-700 leading-relaxed">"{rev.comment}"</p>
                </div>
                <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-bold text-[#0B1E4B]">{rev.name}</p>
                    <p className="text-xs text-slate-500">{rev.role}</p>
                  </div>
                  <span className="text-[11px] text-slate-400">{rev.date}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Video / Story Modal */}
      {videoOpen && (
        <Modal title="Sunlight Realtors — We Deliver Promises" onClose={() => setVideoOpen(false)}>
          <div className="p-6 text-center space-y-4">
            {why.videoUrl ? (
              why.videoUrl.startsWith('/api/media/') ? (
                <video src={getMediaUrl(why.videoUrl)} controls autoPlay playsInline className="w-full max-h-[60vh] rounded bg-black" />
              ) : (
                <iframe title="Sunlight Realtors Overview" src={toEmbedUrl(why.videoUrl)} className="w-full aspect-video rounded" referrerPolicy="strict-origin-when-cross-origin" sandbox="allow-scripts allow-same-origin allow-presentation" allow="autoplay; fullscreen; picture-in-picture" allowFullScreen />
              )
            ) : (
              <>
                <img
                  src={getMediaUrl(why.showcaseImage || '/images/commercial-hub.jpg')}
                  alt="Sunlight Realtors Showcase"
                  className="w-full h-64 object-cover rounded"
                />
                <p className="text-sm text-slate-600">{why.description}</p>
                <Link
                  to="/feature-projects"
                  onClick={() => setVideoOpen(false)}
                  className="inline-block bg-[#F39C12] text-white px-6 py-2.5 rounded text-sm font-semibold"
                >
                  Explore Verified Properties
                </Link>
              </>
            )}
          </div>
        </Modal>
      )}
    </>
  );
};
