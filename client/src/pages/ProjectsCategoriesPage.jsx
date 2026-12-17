import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { SeoHead } from '../components/SeoHead';
import { SectionDivider } from '../components/Layout';
import { getMediaUrl, trackEvent } from '../utils/api';

export const ProjectsCategoriesPage = () => {
  const { siteContent, properties } = useSite();

  useEffect(() => {
    trackEvent('page_view');
  }, []);

  const categories = siteContent?.categories || [];

  const getCountForCategory = (catName) => {
    const norm = catName.toLowerCase().replace(/s$/, '');
    return (properties || []).filter(
      (p) => (p.category || '').toLowerCase().replace(/s$/, '') === norm
    ).length;
  };

  return (
    <>
      <SeoHead
        title="Projects & Property Categories | Sunlight Realtors"
        description="Explore Residential Apartments, Residential Floors, Residential Plots, Commercial Projects, Farm Houses, and EWS (1 RK) properties by Sunlight Realtors."
        path="/projects"
        breadcrumbs={[
          { name: 'Home', path: '/' },
          { name: 'Projects', path: '/projects' },
        ]}
      />

      <section className="bg-[#0B1E4B] text-white py-12 border-b-4 border-[#F39C12]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 text-center">
          <h1 className="text-3xl sm:text-4xl font-bold font-heading">Our Project Categories</h1>
          <SectionDivider centered />
          <p className="text-sm text-slate-300 max-w-2xl mx-auto">
            Choose from curated residential and commercial real-estate verticals across Gurugram, Sohna &amp; NCR.
          </p>
        </div>
      </section>

      {/* 3x2 Image Tile Grid matching propertiez-4.pdf */}
      <section className="py-16 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
          {categories.map((cat) => {
            const count = getCountForCategory(cat.name);
            return (
              <Link
                key={cat.slug}
                to={`/feature-projects?category=${encodeURIComponent(cat.name)}`}
                className="group relative h-64 sm:h-72 rounded-lg overflow-hidden shadow-md border border-slate-200 block"
              >
                <img
                  src={getMediaUrl(cat.image || '/images/hero-home.jpg')}
                  alt={cat.name}
                  loading="lazy"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#050D24]/85 via-[#050D24]/25 to-transparent" />
                <div className="absolute top-3 right-3 bg-[#F39C12] text-white text-xs font-semibold px-3 py-1 rounded shadow">
                  {count} {count === 1 ? 'Project' : 'Projects'}
                </div>
                <div className="absolute inset-x-0 bottom-0 p-5 flex items-end justify-between text-white">
                  <div>
                    <h2 className="text-lg sm:text-xl font-bold font-heading group-hover:text-[#F39C12] transition-colors">
                      {cat.name}
                    </h2>
                    {cat.description && (
                      <p className="text-xs text-slate-200 mt-1 line-clamp-2">{cat.description}</p>
                    )}
                  </div>
                  <span className="w-9 h-9 rounded-full bg-white/15 group-hover:bg-[#F39C12] flex items-center justify-center shrink-0 ml-3 transition-colors">
                    <ArrowRight className="w-4 h-4" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </>
  );
};
