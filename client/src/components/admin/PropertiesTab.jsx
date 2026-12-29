import React, { Suspense, lazy, useMemo, useState, useCallback } from 'react';
import { Plus, Pencil, Trash2, X, Loader2, ExternalLink, Eye, EyeOff, Star, ArrowUp, ArrowDown } from 'lucide-react';
import { api, getMediaUrl, errorMessage } from '../../utils/api';
import { useSite } from '../../context/SiteContext';
import { captureVideoPoster, uploadFile, IMAGE_ACCEPT, VIDEO_ACCEPT } from '../../utils/upload';
import { isPlot, plotDisplay, availableUnits, UNIT_LABELS } from '../../utils/units';
import { Fields, ListEditor, MediaField, UploadButton, UploadContext, Labeled, inputClass, move } from './fields';

// The map library is only downloaded when an admin opens the Location section.
const MapPicker = lazy(() => import('./MapPicker'));

class MapBoundary extends React.Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <p role="alert" className="text-xs text-red-600">The map picker could not load. Reload the page to try again; the rest of the form still saves.</p>
    ) : (
      this.props.children
    );
  }
}

const EMPTY_FORM = {
  title: '', slug: '', category: 'Residential Floors', builder: '', priceDisplay: '', priceNumericLakhs: '', location: '',
  bedrooms: '3', bathrooms: '3', parking: 'Yes', configuration: '', status: 'NEW LAUNCH', unitDetails: 'NA',
  publishedDate: '', published: true, reraNumber: '', plotSize: '', plotSizeMax: '', plotUnit: 'sqyd',
  coverImage: '', heroBannerImage: '', galleryImages: [], videos: [], videoWalkthroughUrl: '',
  floorPlans: [], floorPlanPreviewImage: '', floorPlanBrochureUrl: '', priceList: [], faqs: [],
  overviewTitle: 'Project Overview', overviewImage: '', overviewPoints: [],
  conceptTagline: '', conceptTitle: 'Project Concept', conceptDescription: '', conceptImage: '',
  highlightsTitle: 'HIGHLIGHTS', highlightsImage: '', highlights: [],
  locationTitle: 'Location', mapEmbedUrl: '', latitude: '', longitude: '', mapAddress: '', locationAdvantages: [],
  developmentTitle: 'Development Details', developmentImage: '', developmentDetails: [],
  amenitiesTitle: 'Sports & Outdoor Amenities', amenitiesImage: '', amenities: [],
  seoTitle: '', seoDescription: '',
};

const section = (key, label, extra = []) => [
  { key: `${key}Title`, label: `${label} heading` },
  { key: `${key}Image`, label: `${label} image`, type: 'image' },
  ...extra,
];

const DETAIL_GROUPS = [
  ['Overview', section('overview', 'Overview', [{ key: 'overviewPoints', label: 'Overview points (one per line)', type: 'lines' }])],
  ['Concept', [
    { key: 'conceptTagline', label: 'Concept tagline' },
    ...section('concept', 'Concept', [{ key: 'conceptDescription', label: 'About the project', type: 'textarea' }]),
  ]],
  ['Project highlights', section('highlights', 'Highlights', [{ key: 'highlights', label: 'Highlights (one per line)', type: 'lines' }])],
  ['Location', [
    { key: 'locationTitle', label: 'Location heading' },
    { key: 'mapEmbedUrl', label: 'Google Maps embed link (optional)', help: 'Not needed once a pin is placed above. Share links cannot be shown inside a page.' },
    { key: 'locationAdvantages', label: 'Nearby places (one per line)', type: 'lines' },
  ]],
  ['Development details', section('development', 'Development', [{ key: 'developmentDetails', label: 'Details (one per line)', type: 'lines' }])],
  ['Amenities & facilities', section('amenities', 'Amenities', [{ key: 'amenities', label: 'Amenities (one per line)', type: 'lines' }])],
  ['Search engines (SEO)', [
    { key: 'seoTitle', label: 'Page title' },
    { key: 'seoDescription', label: 'Page description', type: 'textarea' },
  ]],
];

const Group = ({ title, children, open = false }) => {
  const [expanded, setExpanded] = useState(open);
  // Contents are built the first time the section opens, which keeps the long form quick.
  const [seen, setSeen] = useState(open);
  return (
    <section className="border border-slate-200 rounded-lg">
      <button type="button" onClick={() => { setExpanded(!expanded); setSeen(true); }} aria-expanded={expanded} className="w-full flex justify-between items-center px-4 py-3 text-xs font-bold uppercase tracking-wider text-[#0B1E4B] bg-slate-50 rounded-lg">
        <span>{title}</span>
        <span>{expanded ? '−' : '+'}</span>
      </button>
      {/* Hidden rather than removed, so an upload keeps running when the group is collapsed. */}
      {seen && <div hidden={!expanded} className="p-4 space-y-4">{children}</div>}
    </section>
  );
};

const Gallery = ({ form, setForm }) => {
  const images = form.galleryImages;
  const update = (galleryImages) => setForm((prev) => ({ ...prev, galleryImages }));
  const tiny = 'p-1 rounded bg-white border border-slate-300 hover:bg-slate-100 disabled:opacity-30';

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold">Gallery images ({images.length})</span>
        <UploadButton
          accept={IMAGE_ACCEPT}
          multiple
          onUploaded={(file) =>
            setForm((prev) => ({
              ...prev,
              galleryImages: [...prev.galleryImages, file.url],
              // The first picture becomes the primary one.
              coverImage: prev.coverImage || file.url,
            }))
          }
        >
          Upload photos
        </UploadButton>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {images.map((img, i) => (
          <div key={`${img}-${i}`} className={`rounded border p-1.5 space-y-1.5 ${form.coverImage === img ? 'border-[#F39C12] bg-[#FDF6EB]' : 'border-slate-200'}`}>
            <img src={getMediaUrl(img)} alt={`Gallery ${i + 1}`} loading="lazy" decoding="async" className="w-full h-20 object-contain bg-slate-100 rounded" />
            <div className="flex items-center justify-between">
              <button type="button" className={tiny} aria-label="Set as primary image" title="Set as primary image" onClick={() => setForm((p) => ({ ...p, coverImage: img }))}>
                <Star className={`w-3 h-3 ${form.coverImage === img ? 'fill-[#F39C12] text-[#F39C12]' : ''}`} />
              </button>
              <button type="button" className={tiny} disabled={i === 0} aria-label="Move left" onClick={() => update(move(images, i, i - 1))}>
                <ArrowUp className="w-3 h-3 -rotate-90" />
              </button>
              <button type="button" className={tiny} disabled={i === images.length - 1} aria-label="Move right" onClick={() => update(move(images, i, i + 1))}>
                <ArrowDown className="w-3 h-3 -rotate-90" />
              </button>
              <button
                type="button"
                className={`${tiny} text-red-600`}
                aria-label="Delete image"
                onClick={() =>
                  window.confirm('Delete this image?') &&
                  setForm((p) => ({
                    ...p,
                    galleryImages: p.galleryImages.filter((_, n) => n !== i),
                    coverImage: p.coverImage === img ? p.galleryImages.find((u, n) => n !== i) || '' : p.coverImage,
                  }))
                }
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
            <UploadButton
              accept={IMAGE_ACCEPT}
              onUploaded={(file) =>
                setForm((p) => ({
                  ...p,
                  galleryImages: p.galleryImages.map((u, n) => (n === i ? file.url : u)),
                  coverImage: p.coverImage === img ? file.url : p.coverImage,
                }))
              }
            >
              Replace
            </UploadButton>
          </div>
        ))}
      </div>
    </div>
  );
};

const PropertyForm = ({ initial, editingId, onClose, onSaved }) => {
  const { siteContent } = useSite();
  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [uploads, setUploads] = useState(0);
  const [error, setError] = useState('');
  const setBusy = useCallback((step) => setUploads((n) => n + step), []);
  const plot = isPlot(form.category);
  const set = (key) => (value) => setForm((prev) => ({ ...prev, [key]: value }));
  const input = (key) => ({ value: form[key] ?? '', onChange: (e) => set(key)(e.target.value), className: inputClass });

  const categories = [...new Set([...(siteContent?.categories || []).map((c) => c.name), form.category].filter(Boolean))];
  const builders = (siteContent?.builders || []).map((b) => b.name);

  const close = () => {
    if (JSON.stringify(form) !== JSON.stringify(initial) && !window.confirm('Discard your unsaved changes?')) return;
    onClose();
  };

  const addVideo = async (saved, file) => {
    let poster = '';
    try {
      const still = await captureVideoPoster(file);
      if (still) poster = (await uploadFile(still)).url;
    } catch {
      // The video still works without a thumbnail.
    }
    setForm((prev) => ({ ...prev, videos: [...prev.videos, { url: saved.url, title: '', poster }] }));
  };

  const save = async (e) => {
    e.preventDefault();
    setError('');
    if (plot && form.plotSizeMax) {
      if (!form.plotSize) return setError('Enter the minimum plot size as well as the maximum');
      if (Number(form.plotSizeMax) < Number(form.plotSize)) return setError('Maximum plot size cannot be smaller than the minimum');
    }
    setSaving(true);
    try {
      const payload = {
        ...form,
        coverImage: form.coverImage || form.galleryImages[0] || '/images/builder-floors.jpg',
      };
      payload.heroBannerImage = payload.heroBannerImage || payload.coverImage;
      if (editingId) await api.put(`/properties/${editingId}`, payload);
      else await api.post('/properties', payload);
      await onSaved(editingId ? 'Property updated' : 'Property created');
    } catch (err) {
      setError(errorMessage(err, 'Failed to save property'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-2 sm:p-4">
      <div role="dialog" aria-modal="true" className="bg-white rounded-lg max-w-4xl w-full max-h-[94vh] flex flex-col shadow-2xl overflow-hidden">
        <div className="bg-[#0B1E4B] text-white px-5 py-4 flex items-center justify-between border-b-4 border-[#F39C12]">
          <h3 className="font-bold font-heading truncate">{editingId ? `Edit Property: ${form.title}` : 'Add New Property'}</h3>
          <button type="button" onClick={close} aria-label="Close">
            <X className="w-5 h-5" />
          </button>
        </div>

        <UploadContext.Provider value={setBusy}>
          <form onSubmit={save} className="p-4 sm:p-6 overflow-y-auto space-y-4 text-sm">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <Labeled label="Property Title *"><input required {...input('title')} /></Labeled>
              <Labeled label="Category *">
                <select {...input('category')}>
                  {categories.map((c) => <option key={c}>{c}</option>)}
                </select>
              </Labeled>
              <Labeled label="Builder">
                <input {...input('builder')} list="builder-names" />
                <datalist id="builder-names">{builders.map((b) => <option key={b} value={b} />)}</datalist>
              </Labeled>
              <Labeled label="Display Price *"><input required placeholder="₹1.25CR* - ₹1.70CR*" {...input('priceDisplay')} /></Labeled>
              <Labeled label="Base Price (Lakhs, for sorting)"><input type="number" min="0" step="any" {...input('priceNumericLakhs')} /></Labeled>
              <Labeled label="Location *"><input required {...input('location')} /></Labeled>
              <Labeled label="Status"><input {...input('status')} /></Labeled>
              <Labeled label="RERA number"><input {...input('reraNumber')} /></Labeled>
              <Labeled label="Web address" help="Leave empty to make one from the title."><input {...input('slug')} /></Labeled>
              {plot ? (
                <>
                  <Labeled label="Minimum Plot Size"><input type="number" min="0" step="any" placeholder="1000" {...input('plotSize')} /></Labeled>
                  <Labeled label="Maximum Plot Size" help="Leave empty if there is only one size."><input type="number" min={form.plotSize || 0} step="any" placeholder="2500" {...input('plotSizeMax')} /></Labeled>
                  <Labeled label="Plot Measurement Unit" help={availableUnits(siteContent?.measurement).includes('bigha') ? '' : 'Bigha appears after you set its value under Website Content > Plot units.'}>
                    <select {...input('plotUnit')}>
                      {[...new Set([...availableUnits(siteContent?.measurement), form.plotUnit])].map((u) => <option key={u} value={u}>{UNIT_LABELS[u]}</option>)}
                    </select>
                  </Labeled>
                </>
              ) : (
                <>
                  <Labeled label="Configuration (e.g. 3BHK+3T)"><input {...input('configuration')} /></Labeled>
                  <Labeled label="Bedrooms"><input {...input('bedrooms')} /></Labeled>
                  <Labeled label="Bathrooms"><input {...input('bathrooms')} /></Labeled>
                  <Labeled label="Parking"><input {...input('parking')} /></Labeled>
                </>
              )}
            </div>
            <label className="flex items-center gap-2 text-xs font-semibold">
              <input type="checkbox" checked={form.published !== false} onChange={(e) => set('published')(e.target.checked)} />
              Published (visible on the website)
            </label>

            <Group title="Property pictures" open>
              <Gallery form={form} setForm={setForm} />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <MediaField label="Primary image (property cards)" value={form.coverImage} onChange={set('coverImage')} />
                <MediaField label="Detail page banner" value={form.heroBannerImage} onChange={set('heroBannerImage')} />
              </div>
            </Group>

            <Group title={`Walkthrough videos (${form.videos.length})`}>
              <div className="flex flex-wrap items-start gap-3">
                <UploadButton accept={VIDEO_ACCEPT} multiple onUploaded={addVideo}>Upload videos (MP4, WebM)</UploadButton>
              </div>
              <ListEditor
                items={form.videos}
                onChange={set('videos')}
                publishable={false}
                addLabel="Add a YouTube / Vimeo link"
                fields={[
                  { key: 'title', label: 'Video title' },
                  { key: 'url', label: 'Video', type: 'video' },
                  { key: 'poster', label: 'Thumbnail', type: 'image' },
                ]}
              />
              {form.videoWalkthroughUrl && (
                <Labeled label="Earlier embed link (shown only when no videos are listed above)"><input {...input('videoWalkthroughUrl')} /></Labeled>
              )}
            </Group>

            <Group title={`Floor plans (${form.floorPlans.length})`}>
              <UploadButton
                accept={`${IMAGE_ACCEPT},.pdf`}
                multiple
                onUploaded={(saved) =>
                  setForm((prev) => ({
                    ...prev,
                    floorPlans: [
                      ...prev.floorPlans,
                      { url: saved.url, type: saved.mimeType === 'application/pdf' ? 'pdf' : 'image', title: saved.name.replace(/\.[^.]+$/, ''), description: '' },
                    ],
                  }))
                }
              >
                Upload floor plans (images or PDF)
              </UploadButton>
              {form.floorPlans.map((plan, i) => {
                const update = (patch) => set('floorPlans')(form.floorPlans.map((p, n) => (n === i ? { ...p, ...patch } : p)));
                return (
                  <div key={`${plan.url}-${i}`} className="border border-slate-200 bg-slate-50 rounded-lg p-3 space-y-3">
                    <div className="flex flex-wrap items-center gap-3">
                      {plan.type === 'pdf' ? (
                        <a href={getMediaUrl(plan.url)} target="_blank" rel="noreferrer" className="text-xs font-semibold underline">Preview PDF</a>
                      ) : (
                        <a href={getMediaUrl(plan.url)} target="_blank" rel="noreferrer">
                          <img src={getMediaUrl(plan.url)} alt={plan.title} className="w-24 h-20 object-contain bg-white border rounded" />
                        </a>
                      )}
                      <UploadButton
                        accept={`${IMAGE_ACCEPT},.pdf`}
                        onUploaded={(saved) => update({ url: saved.url, type: saved.mimeType === 'application/pdf' ? 'pdf' : 'image' })}
                      >
                        Replace file
                      </UploadButton>
                      <button type="button" disabled={i === 0} onClick={() => set('floorPlans')(move(form.floorPlans, i, i - 1))} className="p-1.5 border rounded bg-white disabled:opacity-30" aria-label="Move up">
                        <ArrowUp className="w-3 h-3" />
                      </button>
                      <button type="button" onClick={() => window.confirm('Delete this floor plan?') && set('floorPlans')(form.floorPlans.filter((_, n) => n !== i))} className="text-xs font-semibold text-red-600 inline-flex items-center gap-1">
                        <Trash2 className="w-3 h-3" /> Delete
                      </button>
                    </div>
                    <Fields
                      value={plan}
                      onChange={(next) => update(next)}
                      fields={[{ key: 'title', label: 'Title' }, { key: 'description', label: 'Description' }]}
                    />
                  </div>
                );
              })}
              <MediaField label="Brochure (PDF, offered after a floor plan request)" kind="pdf" value={form.floorPlanBrochureUrl} onChange={set('floorPlanBrochureUrl')} />
              <MediaField label="Background image of the download banner" value={form.floorPlanPreviewImage} onChange={set('floorPlanPreviewImage')} />
            </Group>

            <Group title="Price list & FAQs">
              <span className="block text-xs font-semibold">Price list</span>
              <ListEditor
                items={form.priceList}
                onChange={set('priceList')}
                titleKey="unit"
                publishable={false}
                addLabel="Add unit type"
                fields={[{ key: 'unit', label: 'Unit type' }, { key: 'size', label: 'Size' }, { key: 'price', label: 'Price' }]}
              />
              <span className="block text-xs font-semibold">Questions & answers</span>
              <ListEditor
                items={form.faqs}
                onChange={set('faqs')}
                titleKey="question"
                publishable={false}
                addLabel="Add question"
                fields={[{ key: 'question', label: 'Question', type: 'textarea', rows: 1 }, { key: 'answer', label: 'Answer', type: 'textarea' }]}
              />
            </Group>

            {DETAIL_GROUPS.map(([title, fields]) => (
              <Group key={title} title={title}>
                {title === 'Location' && (
                  <MapBoundary>
                    <Suspense fallback={<p className="text-xs text-slate-500">Loading map...</p>}>
                      <MapPicker
                        latitude={form.latitude}
                        longitude={form.longitude}
                        address={form.mapAddress}
                        fallbackQuery={form.location}
                        onChange={(patch) => setForm((prev) => ({ ...prev, ...patch }))}
                      />
                    </Suspense>
                  </MapBoundary>
                )}
                <Fields fields={fields} value={form} onChange={setForm} />
              </Group>
            ))}

            <div className="sticky z-10 -bottom-4 sm:-bottom-6 bg-white flex flex-wrap items-center justify-end gap-3 py-3 border-t border-slate-200">
              {error && <span role="alert" className="mr-auto text-xs text-red-600">{error}</span>}
              <button type="button" onClick={close} className="px-4 py-2 border border-slate-300 rounded text-xs font-semibold">Cancel</button>
              <button type="submit" disabled={saving || uploads > 0} className="inline-flex items-center gap-2 bg-[#F39C12] hover:bg-[#D9820B] disabled:opacity-60 text-white px-6 py-2 rounded text-xs font-bold">
                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{uploads > 0 ? 'Waiting for uploads...' : editingId ? 'Save Changes' : 'Create Property'}</span>
              </button>
            </div>
          </form>
        </UploadContext.Provider>
      </div>
    </div>
  );
};

const PAGE_SIZE = 10;

export const PropertiesTab = ({ properties, onRefresh }) => {
  const { siteContent } = useSite();
  const [editor, setEditor] = useState(null);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [page, setPage] = useState(1);
  const [notice, setNotice] = useState({ text: '', error: false });

  const categories = [...new Set(properties.map((p) => p.category))];
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return properties.filter(
      (p) =>
        (category === 'All' || p.category === category) &&
        (!q || [p.title, p.location, p.builder, p._id].some((v) => String(v || '').toLowerCase().includes(q)))
    );
  }, [properties, search, category]);
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pageCount);

  const openCreate = () =>
    setEditor({
      id: null,
      form: { ...EMPTY_FORM, publishedDate: new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) },
    });

  const openEdit = (prop) => {
    const form = Object.fromEntries(
      Object.entries(EMPTY_FORM).map(([key, fallback]) => [key, prop[key] ?? (Array.isArray(fallback) ? [] : '')])
    );
    form.published = prop.published !== false;
    form.plotUnit = prop.plotUnit || 'sqyd';
    setEditor({ id: prop._id, form });
  };

  const run = async (task, success) => {
    setNotice({ text: '', error: false });
    try {
      await task();
      await onRefresh();
      setNotice({ text: success, error: false });
    } catch (err) {
      setNotice({ text: errorMessage(err, 'Something went wrong'), error: true });
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[#0B1E4B] font-heading">Manage Properties &amp; Pictures</h2>
          <p className="text-xs text-slate-500">Listings, photos, walkthrough videos, floor plans and prices.</p>
        </div>
        <button type="button" onClick={openCreate} className="inline-flex items-center gap-2 bg-[#F39C12] hover:bg-[#D9820B] text-white text-sm font-semibold px-4 py-2.5 rounded shadow">
          <Plus className="w-4 h-4" /> Add New Property
        </button>
      </div>

      <div className="flex flex-wrap gap-3">
        <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search title, location, builder or ID" aria-label="Search properties" className={`${inputClass} sm:w-72`} />
        <select value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }} aria-label="Filter by category" className={`${inputClass} sm:w-56`}>
          <option value="All">All categories</option>
          {categories.map((c) => <option key={c}>{c}</option>)}
        </select>
      </div>

      {notice.text && (
        <div role="status" className={`p-3 rounded text-xs border ${notice.error ? 'bg-red-50 border-red-200 text-red-700' : 'bg-emerald-50 border-emerald-200 text-emerald-800'}`}>
          {notice.text}
        </div>
      )}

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
            {filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE).map((p) => (
              <tr key={p._id} className="hover:bg-slate-50/70">
                <td className="py-3 px-4">
                  <div className="flex items-center gap-3 min-w-[220px]">
                    <img src={getMediaUrl(p.coverImage)} alt={p.title} loading="lazy" decoding="async" className="w-12 h-10 object-contain bg-slate-100 rounded border border-slate-200 shrink-0" />
                    <div>
                      <p className="font-bold text-[#0B1E4B] text-xs sm:text-sm">{p.title}</p>
                      <p className="text-[11px] text-slate-500">
                        {isPlot(p.category) ? plotDisplay(p, '', siteContent?.measurement).text : p.configuration || `${p.bedrooms} BHK`}
                        {p.published === false && <span className="ml-2 text-red-600 font-semibold">Unpublished</span>}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="py-3 px-3 text-xs text-slate-600">{p.category}</td>
                <td className="py-3 px-3 text-xs font-bold text-[#F39C12]">{p.priceDisplay}</td>
                <td className="py-3 px-3 text-xs">
                  <span className="px-2 py-0.5 rounded bg-blue-50 text-[#0B1E4B] font-semibold text-[11px]">{p.status}</span>
                </td>
                <td className="py-3 px-3 text-xs text-slate-600">{p.location}</td>
                <td className="py-3 px-4 text-right whitespace-nowrap space-x-2">
                  <a href={`/property/${p.slug}`} target="_blank" rel="noreferrer" title="Preview Property Page" className="inline-flex items-center p-1.5 text-slate-500 hover:text-[#0B1E4B]">
                    <ExternalLink className="w-4 h-4" />
                  </a>
                  <button
                    type="button"
                    title={p.published === false ? 'Publish' : 'Unpublish'}
                    aria-label={`${p.published === false ? 'Publish' : 'Unpublish'} ${p.title}`}
                    onClick={() => run(() => api.put(`/properties/${p._id}`, { published: p.published === false }), p.published === false ? 'Published' : 'Unpublished')}
                    className="inline-flex p-1.5 text-slate-500 hover:text-[#0B1E4B]"
                  >
                    {p.published === false ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                  <button type="button" onClick={() => openEdit(p)} className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B1E4B] hover:text-[#F39C12] px-2 py-1 rounded border border-slate-200">
                    <Pencil className="w-3.5 h-3.5" /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      window.confirm(`Delete "${p.title}" and its pictures, videos and floor plans permanently?`) &&
                      run(() => api.delete(`/properties/${p._id}`), 'Property deleted')
                    }
                    className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 hover:bg-red-50 px-2 py-1 rounded border border-red-200"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Delete
                  </button>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr><td colSpan={6} className="py-8 text-center text-xs text-slate-500">No properties match.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {pageCount > 1 && (
        <div className="flex items-center justify-end gap-3 text-xs">
          <button type="button" disabled={current === 1} onClick={() => setPage(current - 1)} className="px-3 py-1.5 border rounded bg-white disabled:opacity-40">Previous</button>
          <span>Page {current} of {pageCount}</span>
          <button type="button" disabled={current === pageCount} onClick={() => setPage(current + 1)} className="px-3 py-1.5 border rounded bg-white disabled:opacity-40">Next</button>
        </div>
      )}

      {editor && (
        <PropertyForm
          initial={editor.form}
          editingId={editor.id}
          onClose={() => setEditor(null)}
          onSaved={async (message) => {
            setEditor(null);
            await onRefresh();
            setNotice({ text: message, error: false });
          }}
        />
      )}
    </div>
  );
};
