import React, { useEffect } from 'react';
import { SeoHead } from '../components/SeoHead';
import { SectionDivider } from '../components/Layout';
import { useSite } from '../context/SiteContext';
import { trackEvent } from '../utils/api';

export const LegalPage = ({ type = 'terms' }) => {
  const { siteContent } = useSite();
  const isTerms = type === 'terms';

  useEffect(() => {
    trackEvent('page_view');
  }, [type]);

  return (
    <>
      <SeoHead
        title={`${isTerms ? 'Terms & Conditions' : 'Privacy Policy'} | Sunlight Realtors`}
        description={`${isTerms ? 'Terms & Conditions' : 'Privacy Policy'} governing use of the Sunlight Realtors website and property advisory services.`}
        path={isTerms ? '/terms-and-conditions' : '/privacy-policy'}
      />

      <section className="bg-[#0B1E4B] text-white py-12 border-b-4 border-[#F39C12]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center">
          <h1 className="text-3xl sm:text-4xl font-bold font-heading">
            {isTerms ? 'Terms & Conditions' : 'Privacy Policy'}
          </h1>
          <SectionDivider centered />
        </div>
      </section>

      <section className="py-14 bg-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-6 text-sm text-slate-700 leading-relaxed">
          {isTerms ? (
            <>
              <p>{siteContent?.footer?.disclaimerText}</p>
              <h2 className="text-lg font-bold text-[#0B1E4B] font-heading">1. Informational Purpose</h2>
              <p>
                All property pricing, specifications, visuals, floor plans, and availability statuses published on Sunlight Realtors are indicative and subject to revision by respective developers and authorities without prior notice.
              </p>
              <h2 className="text-lg font-bold text-[#0B1E4B] font-heading">2. RERA Verification</h2>
              <p>
                Buyers and investors are advised to independently verify RERA registration numbers, payment schedules, and allotment terms prior to making booking decisions.
              </p>
            </>
          ) : (
            <>
              <h2 className="text-lg font-bold text-[#0B1E4B] font-heading">1. Information We Collect</h2>
              <p>
                When you submit a contact inquiry or request a project floor plan on Sunlight Realtors, we collect your Full Name, Email Address, Mobile Number, and property preferences solely to respond to your advisory request.
              </p>
              <h2 className="text-lg font-bold text-[#0B1E4B] font-heading">2. Communication &amp; Data Protection</h2>
              <p>
                We do not sell or rent client contact information to unrelated third parties. For privacy requests or data removal, write to{' '}
                <a href="mailto:info@sunlightrealtors.in" className="text-[#F39C12] underline">
                  info@sunlightrealtors.in
                </a>
                .
              </p>
            </>
          )}
        </div>
      </section>
    </>
  );
};
