import React, { useEffect, useState } from 'react';
import { PasswordInput } from '../PasswordInput';
import { Save, Loader2, CheckCircle2, Upload } from 'lucide-react';
import { api } from '../../utils/api';

export const WebsiteCmsTab = ({ onSiteUpdated }) => {
  const [content, setContent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    const loadAdminContent = async () => {
      try {
        const res = await api.get('/site-content/admin');
        setContent(res.data.content);
      } finally {
        setLoading(false);
      }
    };
    loadAdminContent();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFeedback('');
    try {
      await api.put('/site-content', content);
      await onSiteUpdated();
      setFeedback('Website content & SMTP settings updated live!');
    } catch (err) {
      setFeedback(err.response?.data?.message || 'Failed to update website settings');
    } finally {
      setSaving(false);
    }
  };

  const handleHeroUpload = async (file) => {
    if (!file) return;
    const fd = new FormData();
    fd.append('images', file);
    const res = await api.post('/properties/upload', fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    if (res.data.urls?.[0]) {
      setContent((prev) => ({
        ...prev,
        homeHero: { ...prev.homeHero, backgroundImage: res.data.urls[0] },
      }));
    }
  };

  if (loading || !content) {
    return <div className="p-8 text-center text-sm text-slate-500">Loading website CMS...</div>;
  }

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[#0B1E4B] font-heading">Update Website Content &amp; SMTP</h2>
          <p className="text-xs text-slate-500">
            Edit homepage copy, contact details, statistics counters, testimonials, and SMTP reply settings.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 bg-[#F39C12] hover:bg-[#D9820B] text-white text-sm font-semibold px-5 py-2.5 rounded shadow"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          <span>{saving ? 'Saving...' : 'Save All Changes'}</span>
        </button>
      </div>

      {feedback && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Brand & Contact */}
      <div className="bg-white rounded-lg border border-slate-200 p-5 space-y-4">
        <h3 className="font-bold text-sm text-[#0B1E4B] border-b pb-2">Brand &amp; Header/Footer Contact Info</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
          <div>
            <label className="block font-semibold mb-1">Primary Email</label>
            <input
              value={content.brand?.topEmail || ''}
              onChange={(e) => setContent({ ...content, brand: { ...content.brand, topEmail: e.target.value } })}
              className="w-full px-3 py-2 border rounded"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Primary Phone</label>
            <input
              value={content.brand?.topPhone || ''}
              onChange={(e) => setContent({ ...content, brand: { ...content.brand, topPhone: e.target.value } })}
              className="w-full px-3 py-2 border rounded"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Secondary Phone</label>
            <input
              value={content.brand?.secondaryPhone || ''}
              onChange={(e) => setContent({ ...content, brand: { ...content.brand, secondaryPhone: e.target.value } })}
              className="w-full px-3 py-2 border rounded"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block font-semibold mb-1">Office Address</label>
            <input
              value={content.brand?.address || ''}
              onChange={(e) => setContent({ ...content, brand: { ...content.brand, address: e.target.value } })}
              className="w-full px-3 py-2 border rounded"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">WhatsApp Number (with country code)</label>
            <input
              value={content.brand?.whatsappNumber || ''}
              onChange={(e) => setContent({ ...content, brand: { ...content.brand, whatsappNumber: e.target.value } })}
              className="w-full px-3 py-2 border rounded"
            />
          </div>
        </div>
      </div>

      {/* Home Hero */}
      <div className="bg-white rounded-lg border border-slate-200 p-5 space-y-4">
        <h3 className="font-bold text-sm text-[#0B1E4B] border-b pb-2">Home &amp; About Hero Section</h3>
        <div className="grid grid-cols-1 gap-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold mb-1">Hero Heading</label>
              <input
                value={content.homeHero?.heading || ''}
                onChange={(e) => setContent({ ...content, homeHero: { ...content.homeHero, heading: e.target.value } })}
                className="w-full px-3 py-2 border rounded"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Hero Background Image</label>
              <div className="flex items-center gap-2">
                <input
                  value={content.homeHero?.backgroundImage || ''}
                  onChange={(e) =>
                    setContent({ ...content, homeHero: { ...content.homeHero, backgroundImage: e.target.value } })
                  }
                  className="w-full px-3 py-2 border rounded"
                />
                <label className="cursor-pointer inline-flex items-center gap-1 bg-[#0B1E4B] text-white px-3 py-2 rounded shrink-0">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload</span>
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => handleHeroUpload(e.target.files[0])} />
                </label>
              </div>
            </div>
          </div>
          <div>
            <label className="block font-semibold mb-1">Hero Description</label>
            <textarea
              rows={3}
              value={content.homeHero?.description || ''}
              onChange={(e) => setContent({ ...content, homeHero: { ...content.homeHero, description: e.target.value } })}
              className="w-full px-3 py-2 border rounded"
            />
          </div>
        </div>
      </div>

      {/* Why Choose Us & Stats */}
      <div className="bg-white rounded-lg border border-slate-200 p-5 space-y-4">
        <h3 className="font-bold text-sm text-[#0B1E4B] border-b pb-2">Why Choose Us &amp; Orange Counters</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          {(content.whyChooseUs?.stats || []).map((st, idx) => (
            <div key={idx} className="p-3 bg-[#FDF6EB] rounded border border-amber-200 space-y-2">
              <label className="block font-semibold">Stat #{idx + 1} Value</label>
              <input
                value={st.value}
                onChange={(e) => {
                  const next = [...content.whyChooseUs.stats];
                  next[idx] = { ...next[idx], value: e.target.value };
                  setContent({ ...content, whyChooseUs: { ...content.whyChooseUs, stats: next } });
                }}
                className="w-full px-2.5 py-1.5 border rounded bg-white"
              />
              <label className="block font-semibold">Label</label>
              <input
                value={st.label}
                onChange={(e) => {
                  const next = [...content.whyChooseUs.stats];
                  next[idx] = { ...next[idx], label: e.target.value };
                  setContent({ ...content, whyChooseUs: { ...content.whyChooseUs, stats: next } });
                }}
                className="w-full px-2.5 py-1.5 border rounded bg-white"
              />
            </div>
          ))}
        </div>
      </div>

      {/* SMTP Configuration for Enquiry Replies */}
      <div className="bg-white rounded-lg border border-slate-200 p-5 space-y-4">
        <div className="flex items-center justify-between border-b pb-2">
          <h3 className="font-bold text-sm text-[#0B1E4B]">SMTP Email Configuration (Enquiry Replies)</h3>
          <span className="text-[11px] text-slate-500">Overrides .env defaults when filled</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
          <div>
            <label className="block font-semibold mb-1">SMTP Host (e.g. smtp.gmail.com)</label>
            <input
              value={content.smtpConfig?.host || ''}
              onChange={(e) => setContent({ ...content, smtpConfig: { ...content.smtpConfig, host: e.target.value } })}
              className="w-full px-3 py-2 border rounded"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">SMTP Port (587 or 465)</label>
            <input
              type="number"
              value={content.smtpConfig?.port || 587}
              onChange={(e) =>
                setContent({ ...content, smtpConfig: { ...content.smtpConfig, port: Number(e.target.value) } })
              }
              className="w-full px-3 py-2 border rounded"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">SMTP Username / Email</label>
            <input
              value={content.smtpConfig?.user || ''}
              onChange={(e) => setContent({ ...content, smtpConfig: { ...content.smtpConfig, user: e.target.value } })}
              className="w-full px-3 py-2 border rounded"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">SMTP Password / App Password</label>
            <PasswordInput
              value={content.smtpConfig?.pass || ''}
              onChange={(e) => setContent({ ...content, smtpConfig: { ...content.smtpConfig, pass: e.target.value } })}
              placeholder="Enter SMTP password"
              className="w-full px-3 py-2 border rounded"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">From Name</label>
            <input
              value={content.smtpConfig?.fromName || 'Sunlight Realtors'}
              onChange={(e) =>
                setContent({ ...content, smtpConfig: { ...content.smtpConfig, fromName: e.target.value } })
              }
              className="w-full px-3 py-2 border rounded"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">From Email</label>
            <input
              value={content.smtpConfig?.fromEmail || ''}
              onChange={(e) =>
                setContent({ ...content, smtpConfig: { ...content.smtpConfig, fromEmail: e.target.value } })
              }
              className="w-full px-3 py-2 border rounded"
            />
          </div>
        </div>
      </div>

      {/* Footer Disclaimer */}
      <div className="bg-white rounded-lg border border-slate-200 p-5 space-y-3 text-xs">
        <h3 className="font-bold text-sm text-[#0B1E4B]">Footer Disclaimer &amp; Copyright</h3>
        <textarea
          rows={4}
          value={content.footer?.disclaimerText || ''}
          onChange={(e) => setContent({ ...content, footer: { ...content.footer, disclaimerText: e.target.value } })}
          className="w-full px-3 py-2 border rounded"
        />
      </div>
    </form>
  );
};
