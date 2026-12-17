import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Target,
  Trophy,
  HeartHandshake,
  CheckCircle2,
  Play,
  Star,
  ArrowRight,
  X,
} from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { SeoHead } from '../components/SeoHead';
import { SectionDivider } from '../components/Layout';
import { PropertyCard } from '../components/PropertyCard';
import { getMediaUrl, trackEvent } from '../utils/api';

const PILLAR_ICONS = {
  target: Target,
  trophy: Trophy,
  'heart-handshake': HeartHandshake,
};

export const HomePage = ({ isAboutPage = false }) => {
  const { siteContent, properties } = useSite();
  const [videoOpen, setVideoOpen] = useState(false);

  useEffect(() => {
    trackEvent('page_view');
  }, [isAboutPage]);

  const hero = siteContent?.homeHero || {};
  const pillars = siteContent?.pillars || [];
  const dreams = siteContent?.buildingDreams || {};
  const why = siteContent?.whyChooseUs || {};
  const feedback = siteContent?.feedbackSection || {};
  const featuredProps = (properties || []).slice(0, 3);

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

        <div className="relative z-10 max-w-3xl mx-auto px-4 sm:px-6 pt-10 pb-24">
          <h1 className="text-3xl sm:text-5xl font-bold text-[#F39C12] tracking-tight font-heading drop-shadow">
            {hero.heading || 'We Are Sunlight Realtors'}
          </h1>
          <SectionDivider centered />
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

      {/* Building Dreams Into Reality Since 2008 */}
      <section className="py-16 sm:py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6">
            <h2 className="text-2xl sm:text-4xl font-bold text-[#0B1E4B] leading-tight font-heading">
              {dreams.heading || 'Building Dreams Into Reality Since 2008'}
            </h2>
            <SectionDivider centered={false} />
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
              <SectionDivider centered={false} />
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
                  Featured Projects
                </h2>
                <SectionDivider centered={false} />
                <p className="text-sm text-slate-600">
                  Verified residential apartments, builder floors &amp; townships across Gurugram &amp; Sohna.
                </p>
              </div>
              <Link
                to="/feature-projects"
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

      {/* Clients Feedback Cream Section */}
      <section className="bg-cream-pattern py-16 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-2xl sm:text-4xl font-bold text-[#0B1E4B] font-heading">
              {feedback.heading || 'Clients Feedback'}
            </h2>
            <SectionDivider centered />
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
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg max-w-2xl w-full overflow-hidden shadow-2xl">
            <div className="bg-[#0B1E4B] text-white px-5 py-3 flex items-center justify-between">
              <span className="font-semibold text-sm">Sunlight Realtors — We Deliver Promises</span>
              <button type="button" onClick={() => setVideoOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 text-center space-y-4">
              {why.videoUrl ? (
                <iframe
                  title="Sunlight Realtors Overview"
                  src={why.videoUrl}
                  className="w-full h-72 rounded"
                  allowFullScreen
                />
              ) : (
                <>
                  <img
                    src={getMediaUrl(why.showcaseImage || '/images/commercial-hub.jpg')}
                    alt="Sunlight Realtors Showcase"
                    className="w-full h-64 object-cover rounded"
                  />
                  <p className="text-sm text-slate-600">
                    Serving homebuyers & investors across Gurugram, Manesar, and Sohna since 2008 with verified projects and end-to-end RERA clarity.
                  </p>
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
          </div>
        </div>
      )}
    </>
  );
};
