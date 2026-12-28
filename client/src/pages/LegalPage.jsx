import React, { useEffect } from 'react';
import { SeoHead } from '../components/SeoHead';
import { useSite } from '../context/SiteContext';
import { trackEvent } from '../utils/api';

export const LegalPage = ({ type = 'terms' }) => {
  const { siteContent } = useSite();
  const isTerms = type === 'terms';
  const title = isTerms ? 'Terms & Conditions' : 'Privacy Policy';
  const sections = siteContent?.legal?.[type] || [];

  useEffect(() => {
    trackEvent('page_view');
  }, [type]);

  return (
    <>
      <SeoHead
        title={`${title} | Sunlight Realtors`}
        description={`${title} governing use of the Sunlight Realtors website and property advisory services.`}
        path={isTerms ? '/terms-and-conditions' : '/privacy-policy'}
      />

      <section className="bg-[#0B1E4B] text-white py-12 border-b-4 border-[#F39C12]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center">
          <h1 className="text-3xl sm:text-4xl font-bold font-heading">{title}</h1>
        </div>
      </section>

      <section className="py-14 bg-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-6 text-sm text-slate-700 leading-relaxed">
          {isTerms && <p>{siteContent?.footer?.disclaimerText}</p>}
          {sections.map((section, i) => (
            <React.Fragment key={`${section.title}-${i}`}>
              <h2 className="text-lg font-bold text-[#0B1E4B] font-heading">{section.title}</h2>
              <p className="whitespace-pre-line">{section.body}</p>
            </React.Fragment>
          ))}
        </div>
      </section>
    </>
  );
};
