import React, { useState } from 'react';
import { Plus, Pencil, Trash2, Upload, X, Loader2, ExternalLink } from 'lucide-react';
import { api, getMediaUrl } from '../../utils/api';

const EMPTY_FORM = {
  title: '',
  slug: '',
  category: 'Residential Floors',
  builder: 'Trehan Home Developers',
  priceDisplay: '',
  priceNumericLakhs: 150,
  location: '',
  bedrooms: '3',
  bathrooms: '3',
  parking: 'Yes',
  configuration: '3BHK',
  status: 'NEW LAUNCH',
  unitDetails: 'NA',
  publishedDate: '',
  featured: true,
  coverImage: '/images/builder-floors.jpg',
  heroBannerImage: '/images/gic-township.jpg',
  galleryImages: ['/images/builder-floors.jpg', '/images/hero-home.jpg'],
  floorPlanPreviewImage: '/images/floorplan-preview.svg',
  floorPlanBrochureUrl: '',
  videoWalkthroughUrl: '',
  overviewPointsText: '',
  conceptTagline: '',
  conceptDescription: '',
  highlightsText: '',
  locationAdvantagesText: '',
  developmentDetailsText: '',
  amenitiesText: '',
  mapEmbedUrl: '',
  seoTitle: '',
  seoDescription: '',
};

const linesToArr = (str) =>
  String(str || '')
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);

export const PropertiesTab = ({ properties, onRefresh }) => {
  const [editingId, setEditingId] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [uploadingField, setUploadingField] = useState('');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  const openCreate = () => {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      publishedDate: new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }),
    });
    setMsg('');
    setFormOpen(true);
  };

  const openEdit = (prop) => {
    setEditingId(prop._id);
    setForm({
      title: prop.title || '',
      slug: prop.slug || '',
      category: prop.category || 'Residential Floors',
      builder: prop.builder || '',
      priceDisplay: prop.priceDisplay || '',
      priceNumericLakhs: prop.priceNumericLakhs || 0,
      location: prop.location || '',
      bedrooms: prop.bedrooms || 'NA',
      bathrooms: prop.bathrooms || 'NA',
      parking: prop.parking || 'Yes',
      configuration: prop.configuration || '',
      status: prop.status || 'NEW LAUNCH',
      unitDetails: prop.unitDetails || 'NA',
      publishedDate: prop.publishedDate || '',
      featured: Boolean(prop.featured),
      coverImage: prop.coverImage || '/images/builder-floors.jpg',
      heroBannerImage: prop.heroBannerImage || prop.coverImage || '/images/gic-township.jpg',
      galleryImages: prop.galleryImages || [],
      floorPlanPreviewImage: prop.floorPlanPreviewImage || '/images/floorplan-preview.svg',
      floorPlanBrochureUrl: prop.floorPlanBrochureUrl || '',
      videoWalkthroughUrl: prop.videoWalkthroughUrl || '',
      overviewPointsText: (prop.overviewPoints || []).join('\n'),
      conceptTagline: prop.conceptTagline || '',
      conceptDescription: prop.conceptDescription || '',
      highlightsText: (prop.highlights || []).join('\n'),
      locationAdvantagesText: (prop.locationAdvantages || []).join('\n'),
      developmentDetailsText: (prop.developmentDetails || []).join('\n'),
      amenitiesText: (prop.amenities || []).join('\n'),
      mapEmbedUrl: prop.mapEmbedUrl || '',
      seoTitle: prop.seoTitle || '',
      seoDescription: prop.seoDescription || '',
    });
    setMsg('');
    setFormOpen(true);
  };

  const handleFileUpload = async (fieldName, files, multiple = false) => {
    if (!files || files.length === 0) return;
    setUploadingField(fieldName);
    setMsg('');
    try {
      const fd = new FormData();
      Array.from(files).forEach((file) => fd.append('images', file));
      const res = await api.post('/properties/upload', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const uploadedUrls = res.data.urls || [];
      if (multiple) {
        setForm((prev) => ({
          ...prev,
          [fieldName]: [...(prev[fieldName] || []), ...uploadedUrls],
        }));
      } else if (uploadedUrls[0]) {
        setForm((prev) => ({ ...prev, [fieldName]: uploadedUrls[0] }));
      }
      setMsg(`Uploaded ${uploadedUrls.length} file(s) successfully.`);
    } catch (err) {
      setMsg(err.response?.data?.message || 'File upload failed');
    } finally {
      setUploadingField('');
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMsg('');
    try {
      const payload = {
        ...form,
        priceNumericLakhs: Number(form.priceNumericLakhs) || 0,
        overviewPoints: linesToArr(form.overviewPointsText),
        highlights: linesToArr(form.highlightsText),
        locationAdvantages: linesToArr(form.locationAdvantagesText),
        developmentDetails: linesToArr(form.developmentDetailsText),
        amenities: linesToArr(form.amenitiesText),
      };
      delete payload.overviewPointsText;
      delete payload.highlightsText;
      delete payload.locationAdvantagesText;
      delete payload.developmentDetailsText;
      delete payload.amenitiesText;

      if (editingId) {
        await api.put(`/properties/${editingId}`, payload);
      } else {
        await api.post('/properties', payload);
      }
      await onRefresh();
      setFormOpen(false);
    } catch (err) {
      setMsg(err.response?.data?.message || 'Failed to save property');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id, title) => {
    if (!window.confirm(`Delete "${title}" permanently?`)) return;
    try {
      await api.delete(`/properties/${id}`);
      await onRefresh();
    } catch (err) {
      alert(err.response?.data?.message || 'Delete failed');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[#0B1E4B] font-heading">Manage Properties &amp; Pictures</h2>
          <p className="text-xs text-slate-500">Add, edit, delete listings and upload cover/hero/gallery/floorplan photos.</p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 bg-[#F39C12] hover:bg-[#D9820B] text-white text-sm font-semibold px-4 py-2.5 rounded shadow"
        >
          <Plus className="w-4 h-4" /> Add New Property
        </button>
      </div>

      {/* Properties Table */}
      <div className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600 uppercase">
              <th className="py-3 px-4">Property</th>
              <th className="py-3 px-3">Category</th>
              <th className="py-3 px-3">Price</th>
              <th className="py-3 px-3">Status</th>
              <th className="py-3 px-3">Location</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {properties.map((p) => (
              <tr key={p._id} className="hover:bg-slate-50/70">
                <td className="py-3 px-4 flex items-center gap-3">
                  <img
                    src={getMediaUrl(p.coverImage)}
                    alt={p.title}
                    className="w-12 h-10 object-cover rounded border border-slate-200 shrink-0"
                  />
                  <div>
                    <p className="font-bold text-[#0B1E4B] text-xs sm:text-sm">{p.title}</p>
                    <p className="text-[11px] text-slate-500">{p.configuration || `${p.bedrooms} BHK`}</p>
                  </div>
                </td>
                <td className="py-3 px-3 text-xs text-slate-600">{p.category}</td>
                <td className="py-3 px-3 text-xs font-bold text-[#F39C12]">{p.priceDisplay}</td>
                <td className="py-3 px-3 text-xs">
                  <span className="px-2 py-0.5 rounded bg-blue-50 text-[#0B1E4B] font-semibold text-[11px]">
                    {p.status}
                  </span>
                </td>
                <td className="py-3 px-3 text-xs text-slate-600">{p.location}</td>
                <td className="py-3 px-4 text-right whitespace-nowrap space-x-2">
                  <a
                    href={`/property/${p.slug}`}
                    target="_blank"
                    rel="noreferrer"
                    title="Preview Property Page"
                    className="inline-flex items-center p-1.5 text-slate-500 hover:text-[#0B1E4B]"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </a>
                  <button
                    type="button"
                    onClick={() => openEdit(p)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B1E4B] hover:text-[#F39C12] px-2 py-1 rounded border border-slate-200"
                  >
                    <Pencil className="w-3.5 h-3.5" /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(p._id, p.title)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 hover:bg-red-50 px-2 py-1 rounded border border-red-200"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add / Edit Property Modal */}
      {formOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg max-w-4xl w-full max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="bg-[#0B1E4B] text-white px-6 py-4 flex items-center justify-between border-b-4 border-[#F39C12]">
              <h3 className="font-bold font-heading">
                {editingId ? `Edit Property: ${form.title}` : 'Add New Property'}
              </h3>
              <button type="button" onClick={() => setFormOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 overflow-y-auto space-y-5 text-sm">
              {msg && <div className="p-3 bg-blue-50 border border-blue-200 text-[#0B1E4B] rounded text-xs">{msg}</div>}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">Property Title *</label>
                  <input
                    required
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Category *</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded text-xs"
                  >
                    <option>Residential Apartments</option>
                    <option>Residential Apartment</option>
                    <option>Residential Floors</option>
                    <option>Residential Plots</option>
                    <option>Commercial Projects</option>
                    <option>Farm House</option>
                    <option>EWS (1 RK)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Builder</label>
                  <input
                    value={form.builder}
                    onChange={(e) => setForm({ ...form, builder: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Display Price *</label>
                  <input
                    required
                    placeholder="₹1.25CR* - ₹1.70CR*"
                    value={form.priceDisplay}
                    onChange={(e) => setForm({ ...form, priceDisplay: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Base Price (Lakhs for sorting)</label>
                  <input
                    type="number"
                    value={form.priceNumericLakhs}
                    onChange={(e) => setForm({ ...form, priceNumericLakhs: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Location *</label>
                  <input
                    required
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Configuration (e.g. 3BHK+3T)</label>
                  <input
                    value={form.configuration}
                    onChange={(e) => setForm({ ...form, configuration: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Status</label>
                  <input
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded text-xs"
                  />
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">Beds</label>
                    <input
                      value={form.bedrooms}
                      onChange={(e) => setForm({ ...form, bedrooms: e.target.value })}
                      className="w-full px-2 py-2 border border-slate-300 rounded text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">Baths</label>
                    <input
                      value={form.bathrooms}
                      onChange={(e) => setForm({ ...form, bathrooms: e.target.value })}
                      className="w-full px-2 py-2 border border-slate-300 rounded text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">Parking</label>
                    <input
                      value={form.parking}
                      onChange={(e) => setForm({ ...form, parking: e.target.value })}
                      className="w-full px-2 py-2 border border-slate-300 rounded text-xs"
                    />
                  </div>
                </div>
              </div>

              {/* Image Upload Section */}
              <div className="bg-slate-50 p-4 rounded-lg border border-slate-200 space-y-4">
                <h4 className="font-bold text-xs uppercase tracking-wider text-[#0B1E4B]">
                  Property Pictures Upload
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Cover Image */}
                  <div className="bg-white p-3 rounded border border-slate-200 space-y-2">
                    <label className="block text-xs font-semibold">Card Cover Image</label>
                    <div className="flex items-center gap-3">
                      <img src={getMediaUrl(form.coverImage)} alt="Cover" className="w-16 h-12 object-cover rounded border" />
                      <label className="cursor-pointer inline-flex items-center gap-1.5 bg-[#0B1E4B] text-white text-xs px-3 py-2 rounded">
                        <Upload className="w-3.5 h-3.5" />
                        <span>{uploadingField === 'coverImage' ? 'Uploading...' : 'Upload Photo'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => handleFileUpload('coverImage', e.target.files)}
                        />
                      </label>
                    </div>
                  </div>

                  {/* Hero Banner Image */}
                  <div className="bg-white p-3 rounded border border-slate-200 space-y-2">
                    <label className="block text-xs font-semibold">Detail Hero Banner Image</label>
                    <div className="flex items-center gap-3">
                      <img src={getMediaUrl(form.heroBannerImage)} alt="Hero" className="w-16 h-12 object-cover rounded border" />
                      <label className="cursor-pointer inline-flex items-center gap-1.5 bg-[#0B1E4B] text-white text-xs px-3 py-2 rounded">
                        <Upload className="w-3.5 h-3.5" />
                        <span>{uploadingField === 'heroBannerImage' ? 'Uploading...' : 'Upload Banner'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => handleFileUpload('heroBannerImage', e.target.files)}
                        />
                      </label>
                    </div>
                  </div>
                </div>

                {/* Multi-Photo Gallery Upload */}
                <div className="bg-white p-3 rounded border border-slate-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold">Project Gallery Images ({(form.galleryImages || []).length})</label>
                    <label className="cursor-pointer inline-flex items-center gap-1.5 bg-[#F39C12] text-white text-xs px-3 py-1.5 rounded font-semibold">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{uploadingField === 'galleryImages' ? 'Uploading...' : 'Upload Multiple Photos'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        className="hidden"
                        onChange={(e) => handleFileUpload('galleryImages', e.target.files, true)}
                      />
                    </label>
                  </div>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {(form.galleryImages || []).map((img, i) => (
                      <div key={`${img}-${i}`} className="relative group">
                        <img src={getMediaUrl(img)} alt="" className="w-16 h-14 object-cover rounded border" />
                        <button
                          type="button"
                          onClick={() =>
                            setForm((prev) => ({
                              ...prev,
                              galleryImages: prev.galleryImages.filter((_, idx) => idx !== i),
                            }))
                          }
                          className="absolute -top-1.5 -right-1.5 bg-red-600 text-white rounded-full p-0.5"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Project Detail Sections */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">Overview Bullets (one per line)</label>
                  <textarea
                    rows={3}
                    value={form.overviewPointsText}
                    onChange={(e) => setForm({ ...form, overviewPointsText: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Highlights (one per line)</label>
                  <textarea
                    rows={3}
                    value={form.highlightsText}
                    onChange={(e) => setForm({ ...form, highlightsText: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Location Advantages (one per line)</label>
                  <textarea
                    rows={3}
                    value={form.locationAdvantagesText}
                    onChange={(e) => setForm({ ...form, locationAdvantagesText: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Amenities (one per line)</label>
                  <textarea
                    rows={3}
                    value={form.amenitiesText}
                    onChange={(e) => setForm({ ...form, amenitiesText: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded text-xs"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="px-4 py-2 border border-slate-300 rounded text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 bg-[#F39C12] hover:bg-[#D9820B] text-white px-6 py-2 rounded text-xs font-bold"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{editingId ? 'Save Changes' : 'Create Property'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
