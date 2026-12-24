import React, { useEffect, useState } from 'react';
import { Phone, Mail, MapPin, Facebook, Instagram, Youtube, CheckCircle2, Loader2 } from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { SeoHead } from '../components/SeoHead';
import { api, getMediaUrl, trackEvent } from '../utils/api';

export const ContactPage = () => {
  const { siteContent } = useSite();
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    mobileNumber: '',
    message: '',
    botcheck: false,
  });
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    trackEvent('page_view');
  }, []);

  const brand = siteContent?.brand || {};
  const contact = siteContent?.contactPage || {};

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setSuccessMsg('');
    setErrorMsg('');

    const accessKey = (import.meta.env.VITE_WEB3FORMS_ACCESS_KEY || '').trim();
    if (!accessKey || accessKey === 'your_web3forms_access_key_here') {
      setErrorMsg('Web3Forms access key is not configured. Please set VITE_WEB3FORMS_ACCESS_KEY in client/.env.');
      setSubmitting(false);
      return;
    }

    try {
      const response = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          access_key: accessKey,
          subject: `New Contact Query from ${form.fullName} — Sunlight Realtors`,
          from_name: 'Sunlight Realtors Website',
          name: form.fullName,
          email: form.email,
          phone: form.mobileNumber,
          message: form.message,
          source: 'Contact Us Page',
          botcheck: form.botcheck,
        }),
      });

      const web3Data = await response.json();
      if (!response.ok || !web3Data.success) {
        throw new Error(web3Data.message || 'Unable to submit message via Web3Forms.');
      }

      // Also save to backend enquiries DB/Admin portal
      let dbError = '';
      try {
        await api.post('/enquiries', {
          fullName: form.fullName,
          email: form.email,
          mobileNumber: form.mobileNumber,
          message: form.message,
          sourcePage: 'Contact Us',
        });
      } catch (dbErr) {
        dbError = dbErr.response?.data?.message || dbErr.message || 'Database save failed';
        console.error('[ContactPage] Failed to save enquiry to backend:', dbErr);
      }

      setSuccessMsg('Thank you! Your message has been sent successfully.');
      if (dbError) {
        setErrorMsg(`Email sent via Web3Forms, but saving to database failed: ${dbError}`);
      }
      setForm({ fullName: '', email: '', mobileNumber: '', message: '', botcheck: false });
    } catch (err) {
      setErrorMsg(err.message || 'Unable to submit message right now.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <SeoHead
        title="Contact Us | Sunlight Realtors — Sector 52 Gurugram"
        description="Get in touch with Sunlight Realtors at 1214 Sec 52 Gurugram or call +91 909 6069 560 for verified property guidance."
        path="/contact-us"
        breadcrumbs={[
          { name: 'Home', path: '/' },
          { name: 'Contact Us', path: '/contact-us' },
        ]}
      />

      {/* Contact Hero matching contact-us-5.pdf */}
      <section className="relative min-h-[340px] flex items-center justify-center text-center text-white overflow-hidden">
        <img
          src={getMediaUrl(siteContent?.homeHero?.backgroundImage || '/images/hero-home.jpg')}
          alt="Contact Sunlight Realtors"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-[#050D24]/75" />
        <div className="relative z-10 max-w-3xl mx-auto px-4 sm:px-6 pt-8 pb-24">
          <h1 className="text-3xl sm:text-5xl font-bold text-[#F39C12] font-heading">
            {contact.heroHeading || 'We want to hear from you!'}
          </h1>
          <p className="mt-3 text-sm sm:text-base text-slate-100 leading-relaxed">
            {contact.heroDescription ||
              "Your journey to finding the perfect property starts with a conversation. Whether you have questions, need guidance, or are ready to explore, we're here to help every step of the way."}
          </p>
        </div>
      </section>

      {/* Overlapping Two-Column Split Card */}
      <section className="relative z-20 -mt-16 pb-16 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left Column: Orange Get in touch Card */}
          <div className="lg:col-span-5 bg-white rounded-md shadow-xl border border-slate-100 overflow-hidden flex flex-col">
            <div className="bg-[#F39C12] px-7 py-5 text-white">
              <h2 className="text-2xl font-bold font-heading">{contact.getInTouchHeading || 'Get in touch'}</h2>
            </div>
            <div className="p-7 flex-1 flex flex-col justify-between space-y-6">
              <div>
                <p className="text-sm text-slate-600 leading-relaxed">{contact.getInTouchText}</p>
                <div className="border-t border-slate-200 my-6" />
                <h3 className="text-base font-bold text-[#0B1E4B] mb-4 font-heading">Contact Information</h3>
                <div className="space-y-4 text-sm text-slate-700">
                  <div className="flex items-center gap-3">
                    <span className="w-9 h-9 rounded-full bg-[#FEF3E2] text-[#F39C12] flex items-center justify-center shrink-0">
                      <Phone className="w-4 h-4" />
                    </span>
                    <a href={`tel:${(brand.topPhone || '+919096069560').replace(/[^+\d]/g, '')}`} className="hover:text-[#F39C12]">
                      {brand.topPhone || '+91 909 6069 560'}
                    </a>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="w-9 h-9 rounded-full bg-[#FEF3E2] text-[#F39C12] flex items-center justify-center shrink-0">
                      <Mail className="w-4 h-4" />
                    </span>
                    <a href={`mailto:${brand.topEmail || 'sunlightrealtors@gmail.com'}`} className="hover:text-[#F39C12]">
                      {brand.topEmail || 'sunlightrealtors@gmail.com'}
                    </a>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="w-9 h-9 rounded-full bg-[#FEF3E2] text-[#F39C12] flex items-center justify-center shrink-0">
                      <MapPin className="w-4 h-4" />
                    </span>
                    <span>{brand.address || 'Address -1214 Sec 52 Gurugram'}</span>
                  </div>
                </div>
              </div>

              <div>
                <h4 className="text-sm font-bold text-[#0B1E4B] mb-3">Follow Us</h4>
                <div className="flex items-center gap-3">
                  <a
                    href={brand.facebookUrl || '#'}
                    target="_blank"
                    rel="noreferrer"
                    aria-label="Facebook"
                    className="w-9 h-9 rounded-md bg-[#F39C12] hover:bg-[#D9820B] text-white flex items-center justify-center transition-colors"
                  >
                    <Facebook className="w-4 h-4" />
                  </a>
                  <a
                    href={brand.instagramUrl || '#'}
                    target="_blank"
                    rel="noreferrer"
                    aria-label="Instagram"
                    className="w-9 h-9 rounded-md bg-[#F39C12] hover:bg-[#D9820B] text-white flex items-center justify-center transition-colors"
                  >
                    <Instagram className="w-4 h-4" />
                  </a>
                  <a
                    href={brand.youtubeUrl || 'https://youtube.com/@sunlightrealtors006?si=YJzN3duAcsbu7_uV'}
                    target="_blank"
                    rel="noreferrer"
                    aria-label="YouTube"
                    className="w-9 h-9 rounded-md bg-[#F39C12] hover:bg-[#D9820B] text-white flex items-center justify-center transition-colors"
                  >
                    <Youtube className="w-4 h-4" />
                  </a>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Navy Header Contact Us Form Card */}
          <div className="lg:col-span-7 bg-white rounded-md shadow-xl border border-slate-100 overflow-hidden">
            <div className="bg-[#0B1E4B] px-7 py-5 text-white border-b-4 border-[#F39C12]">
              <h2 className="text-2xl font-bold font-heading">{contact.formHeading || 'Contact Us'}</h2>
              <p className="text-xs text-slate-300 mt-0.5">
                {contact.formSubheading || 'Feel free to contact with us.'}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="p-7 space-y-5">
              {/* Honeypot field for Web3Forms spam protection */}
              <input
                type="checkbox"
                name="botcheck"
                checked={form.botcheck}
                onChange={(e) => setForm({ ...form, botcheck: e.target.checked })}
                className="hidden"
                tabIndex={-1}
                autoComplete="off"
              />
              {successMsg && (
                <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded flex items-center gap-2.5 text-sm">
                  <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-600" />
                  <span>{successMsg}</span>
                </div>
              )}
              {errorMsg && (
                <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded text-sm">
                  {errorMsg}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Full Name</label>
                <input
                  type="text"
                  required
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  placeholder="Full Name"
                  className="w-full px-4 py-3 border border-slate-300 rounded text-sm focus:outline-none focus:border-[#0B1E4B]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Email Address</label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="Email Address"
                    className="w-full px-4 py-3 border border-slate-300 rounded text-sm focus:outline-none focus:border-[#0B1E4B]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Mobile Number</label>
                  <input
                    type="tel"
                    required
                    value={form.mobileNumber}
                    onChange={(e) => setForm({ ...form, mobileNumber: e.target.value })}
                    placeholder="Mobile Number"
                    className="w-full px-4 py-3 border border-slate-300 rounded text-sm focus:outline-none focus:border-[#0B1E4B]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Enter Your Message</label>
                <textarea
                  rows={5}
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  placeholder="Enter Your Message"
                  className="w-full px-4 py-3 border border-slate-300 rounded text-sm focus:outline-none focus:border-[#0B1E4B]"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center justify-center gap-2 border-2 border-[#0EA5E9] text-[#0B1E4B] hover:bg-[#0B1E4B] hover:text-white hover:border-[#0B1E4B] font-semibold text-sm px-8 py-3 rounded transition-all"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{submitting ? 'Sending Message...' : 'Send Message'}</span>
              </button>
            </form>
          </div>
        </div>

        {/* Full-Width Sector 52 Gurugram Map */}
        <div className="max-w-6xl mx-auto mt-10 bg-white rounded-md shadow-md border border-slate-200 overflow-hidden">
          <iframe
            title="Sunlight Realtors — Sector 52 Gurugram Location"
            src={
              contact.mapEmbedUrl ||
              'https://maps.google.com/maps?q=Sector+52+Gurugram&t=&z=13&ie=UTF8&iwloc=&output=embed'
            }
            className="w-full h-80 border-0"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
      </section>
    </>
  );
};
