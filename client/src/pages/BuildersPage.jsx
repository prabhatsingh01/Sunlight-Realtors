import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Building2, ArrowRight } from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { SeoHead } from '../components/SeoHead';
import { SectionDivider } from '../components/Layout';
import { trackEvent } from '../utils/api';

export const BuildersPage = () => {
  const { siteContent, properties } = useSite();

  useEffect(() => {
    trackEvent('page_view');
  }, []);

  const builders = siteContent?.builders || [];

  const getCountForBuilder = (builderName) => {
    return (properties || []).filter((p) =>
      (p.builder || '').toLowerCase().includes(builderName.split(' ')[0].toLowerCase())
    ).length;
  };

  return (
    <>
      <SeoHead
        title="Our Partner Builders | Sunlight Realtors — Gurugram & NCR"
        description="Explore verified projects from Smart World, Trehan, Laburnum, Ashiana Housing, JMS, Meffier, and leading NCR developers."
        path="/builders"
        breadcrumbs={[
          { name: 'Home', path: '/' },
          { name: 'Builders', path: '/builders' },
        ]}
      />

      <section className="bg-[#0B1E4B] text-white py-12 border-b-4 border-[#F39C12]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 text-center">
          <h1 className="text-3xl sm:text-4xl font-bold font-heading">Partner Builders &amp; Developers</h1>
          <SectionDivider centered />
          <p className="text-sm text-slate-300 max-w-2xl mx-auto">
            We collaborate exclusively with reputed real-estate developers delivering timely possession and verified developments across Gurugram and Sohna.
          </p>
        </div>
      </section>

      <section className="py-16 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {builders.map((b) => {
            const count = getCountForBuilder(b.name);
            return (
              <div
                key={b.slug}
                className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm hover:shadow-lg transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="w-12 h-12 rounded-lg bg-[#FEF3E2] text-[#F39C12] flex items-center justify-center mb-4">
                    <Building2 className="w-6 h-6" />
                  </div>
                  <h2 className="text-lg font-bold text-[#0B1E4B] font-heading">{b.name}</h2>
                  <p className="text-sm text-slate-600 mt-2 leading-relaxed">{b.description}</p>
                </div>
                <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-500">
                    {count} Listed {count === 1 ? 'Project' : 'Projects'}
                  </span>
                  <Link
                    to={`/feature-projects?builder=${encodeURIComponent(b.name)}`}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#F39C12] hover:text-[#0B1E4B]"
                  >
                    <span>Explore Projects</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </>
  );
};
