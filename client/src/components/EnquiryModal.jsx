import React, { useState } from 'react';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { api, getMediaUrl, trackEvent, errorMessage } from '../utils/api';
import { useSite } from '../context/SiteContext';
import { Modal } from './Modal';

const MODES = {
  floorplan: {
    title: (p) => (p ? `Floor Plan & Brochure — ${p.title}` : 'Request Floor Plan'),
    message: (p) => (p ? `Please share brochure & floor plan details for ${p.title}.` : ''),
    button: 'Request Floor Plan',
  },
  enquiry: {
    title: (p) => (p ? `Enquire — ${p.title}` : 'Request Property Information'),
    message: (p) => (p ? `I am interested in ${p.title}. Please share details and the price list.` : ''),
    button: 'Send Enquiry',
  },
  visit: {
    title: (p) => (p ? `Book a Site Visit — ${p.title}` : 'Book a Site Visit'),
    message: () => '',
    button: 'Request Visit',
  },
};

const inputClass = 'w-full px-3.5 py-2.5 border border-slate-300 rounded text-sm focus:outline-none focus:border-[#0B1E4B]';

const EnquiryForm = ({ onClose, property, source, mode }) => {
  const { siteContent } = useSite();
  const config = MODES[mode];
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    mobileNumber: '',
    message: config.message(property),
    visitDate: '',
    visitMode: 'At the site',
    botcheck: false,
  });
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg('');
    try {
      const res = await api.post('/enquiries', {
        ...form,
        visitDate: mode === 'visit' ? form.visitDate : '',
        sourcePage: source,
        propertyId: property?._id || null,
        propertyTitle: property?.title || '',
      });
      if (mode === 'floorplan') {
        trackEvent('floorplan_request', { propertySlug: property?.slug || '', propertyTitle: property?.title || '' });
      }
      setSuccessMsg(res.data.message);
    } catch (err) {
      setErrorMsg(errorMessage(err, 'Unable to submit request. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  const field = (label, control) => (
    <label className="block text-xs font-semibold text-slate-700">
      {label}
      <span className="block mt-1 font-normal">{control}</span>
    </label>
  );

  return (
    <Modal title={config.title(property)} onClose={onClose} className="max-w-md">
      <div className="p-6">
        {successMsg ? (
          <div className="text-center py-6 space-y-3">
            <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
            <p className="font-semibold text-[#0B1E4B]">{successMsg}</p>
            {mode === 'floorplan' && property?.floorPlanBrochureUrl && (
              <a
                href={getMediaUrl(property.floorPlanBrochureUrl)}
                target="_blank"
                rel="noreferrer"
                className="inline-block bg-[#F39C12] text-white px-5 py-2.5 rounded text-sm font-semibold"
              >
                Open Brochure PDF
              </a>
            )}
            <div>
              <button type="button" onClick={onClose} className="mt-2 text-sm text-slate-500 hover:text-[#0B1E4B] underline">
                Close Window
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <p className="text-xs text-slate-500">{siteContent?.enquiryForm?.modalSubtitle}</p>
            {errorMsg && (
              <div role="alert" className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded">{errorMsg}</div>
            )}
            <input type="checkbox" checked={form.botcheck} onChange={(e) => setForm({ ...form, botcheck: e.target.checked })} className="hidden" tabIndex={-1} />
            {field('Full Name *', <input required value={form.fullName} onChange={set('fullName')} placeholder="Enter your full name" className={inputClass} />)}
            {field('Email Address *', <input type="email" required value={form.email} onChange={set('email')} placeholder="name@example.com" className={inputClass} />)}
            {field('Mobile Number *', <input type="tel" required value={form.mobileNumber} onChange={set('mobileNumber')} placeholder="+91 98XXXXXXXX" className={inputClass} />)}
            {mode === 'visit' && (
              <div className="grid grid-cols-2 gap-3">
                {field('Visit date *', <input type="date" required min={new Date().toLocaleDateString('en-CA')} value={form.visitDate} onChange={set('visitDate')} className={inputClass} />)}
                {field(
                  'Visit type',
                  <select value={form.visitMode} onChange={set('visitMode')} className={inputClass}>
                    <option>At the site</option>
                    <option>Video tour</option>
                  </select>
                )}
              </div>
            )}
            {field('Message', <textarea rows={3} value={form.message} onChange={set('message')} className={inputClass} />)}
            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-[#F39C12] hover:bg-[#D9820B] disabled:opacity-60 text-white font-semibold py-3 rounded transition-colors flex items-center justify-center gap-2"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{submitting ? 'Sending...' : config.button}</span>
            </button>
          </form>
        )}
      </div>
    </Modal>
  );
};

// Mounted only while open, so every opening starts with a clean form for the current property.
export const EnquiryModal = ({ isOpen, onClose, property = null, source = 'Floor Plan Request', mode = 'floorplan' }) =>
  isOpen ? <EnquiryForm onClose={onClose} property={property} source={source} mode={mode} /> : null;
