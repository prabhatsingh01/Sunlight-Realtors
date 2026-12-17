import React, { useState } from 'react';
import { X, CheckCircle2, Loader2 } from 'lucide-react';
import { api, trackEvent } from '../utils/api';

export const EnquiryModal = ({ isOpen, onClose, property = null, source = 'Floor Plan Request' }) => {
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    mobileNumber: '',
    message: property ? `Please share brochure & floor plan details for ${property.title}.` : '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const res = await api.post('/enquiries', {
        ...form,
        sourcePage: source,
        propertyId: property?._id || null,
        propertyTitle: property?.title || '',
      });
      await trackEvent('floorplan_request', {
        propertySlug: property?.slug || '',
        propertyTitle: property?.title || '',
      });
      setSuccessMsg(res.data.message || 'Floor plan request submitted!');
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Unable to submit request. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-white rounded-lg max-w-md w-full shadow-2xl overflow-hidden animate-in fade-in">
        <div className="bg-[#0B1E4B] text-white px-6 py-4 flex items-center justify-between border-b-4 border-[#F39C12]">
          <div>
            <h3 className="font-bold text-lg font-heading">
              {property ? `Floor Plan & Brochure — ${property.title}` : 'Request Property Information'}
            </h3>
            <p className="text-xs text-slate-300 mt-0.5">We will email & WhatsApp the verified details right away.</p>
          </div>
          <button type="button" onClick={onClose} className="text-slate-300 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6">
          {successMsg ? (
            <div className="text-center py-6 space-y-3">
              <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
              <p className="font-semibold text-[#0B1E4B]">{successMsg}</p>
              {property?.floorPlanBrochureUrl && (
                <a
                  href={property.floorPlanBrochureUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-block bg-[#F39C12] text-white px-5 py-2.5 rounded text-sm font-semibold"
                >
                  Open Floor Plan PDF
                </a>
              )}
              <div>
                <button
                  type="button"
                  onClick={onClose}
                  className="mt-2 text-sm text-slate-500 hover:text-[#0B1E4B] underline"
                >
                  Close Window
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {errorMsg && (
                <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded">{errorMsg}</div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  placeholder="Enter your full name"
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded text-sm focus:outline-none focus:border-[#0B1E4B]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address *</label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="name@example.com"
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded text-sm focus:outline-none focus:border-[#0B1E4B]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Mobile Number *</label>
                <input
                  type="tel"
                  required
                  value={form.mobileNumber}
                  onChange={(e) => setForm({ ...form, mobileNumber: e.target.value })}
                  placeholder="+91 98XXXXXXXX"
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded text-sm focus:outline-none focus:border-[#0B1E4B]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Message</label>
                <textarea
                  rows={3}
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded text-sm focus:outline-none focus:border-[#0B1E4B]"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-[#F39C12] hover:bg-[#D9820B] text-white font-semibold py-3 rounded transition-colors flex items-center justify-center gap-2"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{submitting ? 'Sending...' : 'Request Floor Plan'}</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
