import React, { useCallback, useEffect, useState } from 'react';
import { Save, Loader2 } from 'lucide-react';
import { api, errorMessage } from '../../utils/api';
import { PasswordInput } from '../PasswordInput';
import { Fields, ListEditor, UploadContext, Labeled, inputClass } from './fields';

const text = (key, label, help) => ({ key, label, help });
const area = (key, label, help) => ({ key, label, type: 'textarea', help });
const image = (key, label) => ({ key, label, type: 'image' });
const lines = (key, label) => ({ key, label: `${label} (one per line)`, type: 'lines' });
const list = (key, label, options) => ({ key, label, type: 'list', list: options });
const photos = (key, label) =>
  list(key, label, { fields: [image('image', 'Picture')], publishable: false, addLabel: 'Add picture' });

const heroFields = [
  text('heading', 'Heading'),
  area('description', 'Description'),
  text('primaryCtaText', 'First button text'),
  text('primaryCtaLink', 'First button link'),
  text('secondaryCtaText', 'Second button text'),
  text('secondaryCtaLink', 'Second button link'),
];

// Each section edits one key of the site content. `list` sections edit an array directly.
const SECTIONS = [
  { id: 'brand', label: 'Brand & contacts', key: 'brand', fields: [
    text('name', 'Company name'), text('tagline', 'Tagline'), image('logoUrl', 'Logo'),
    text('topEmail', 'Primary Email'), text('topPhone', 'Primary Phone'), text('secondaryPhone', 'Secondary Phone'),
    text('address', 'Office Address'), text('whatsappNumber', 'WhatsApp Number (with country code)'),
    text('facebookUrl', 'Facebook link'), text('instagramUrl', 'Instagram link'), text('youtubeUrl', 'YouTube link'), text('linkedinUrl', 'LinkedIn link'),
  ] },
  { id: 'hero', label: 'Home banners', key: 'homeHero', fields: [
    ...heroFields, image('backgroundImage', 'Background image (also used when there are no sliders)'),
    list('slides', 'Banner slider (replaces the single banner on the homepage)', {
      titleKey: 'heading', addLabel: 'Add slide', fields: [image('image', 'Slide picture'), ...heroFields],
    }),
  ] },
  { id: 'pillars', label: 'Vision, goals, mission', key: 'pillars', list: { addLabel: 'Add card', fields: [
    text('title', 'Title'),
    { key: 'icon', label: 'Icon', type: 'select', options: [['target', 'Target'], ['trophy', 'Trophy'], ['heart-handshake', 'Handshake']] },
    area('description', 'Description'),
  ] } },
  { id: 'about', label: 'About us', key: 'buildingDreams', fields: [
    text('heading', 'Heading'), area('description', 'Description'), lines('highlights', 'Bullet points'),
    { key: 'collageImages', label: 'Collage pictures (first four are shown)', type: 'images' },
  ] },
  { id: 'why', label: 'Why choose us', key: 'whyChooseUs', fields: [
    text('heading', 'Heading'), area('description', 'Description'), text('ctaText', 'Button text'), text('ctaLink', 'Button link'),
    image('backgroundImage', 'Background image'), image('showcaseImage', 'Showcase image'),
    { key: 'videoUrl', label: 'Overview video', type: 'video' },
    list('stats', 'Counters', { titleKey: 'label', addLabel: 'Add counter', fields: [text('value', 'Value'), text('label', 'Label')] }),
  ] },
  { id: 'services', label: 'Services & facilities', key: 'services', fields: [
    text('heading', 'Heading'), text('subtitle', 'Subtitle'),
    list('items', 'Services (the homepage section appears once you add one)', {
      addLabel: 'Add service', fields: [text('title', 'Title'), area('description', 'Description'), image('image', 'Picture')],
    }),
  ] },
  { id: 'reviews', label: 'Testimonials', key: 'feedbackSection', fields: [
    text('heading', 'Heading'), area('subtitle', 'Subtitle'),
    list('reviews', 'Reviews', { titleKey: 'name', addLabel: 'Add testimonial', fields: [
      text('name', 'Client name'), text('role', 'Role / location'), { key: 'rating', label: 'Stars (1-5)', type: 'number' }, text('date', 'Date'), area('comment', 'Comment'),
    ] }),
  ] },
  { id: 'faq', label: 'FAQs', key: 'faqSection', fields: [
    list('items', 'Homepage questions', { titleKey: 'question', addLabel: 'Add question', fields: [text('question', 'Question'), area('answer', 'Answer')] }),
  ] },
  { id: 'contact', label: 'Contact page', key: 'contactPage', fields: [
    text('heroHeading', 'Banner heading'), area('heroDescription', 'Banner text'), text('getInTouchHeading', 'Left card heading'),
    area('getInTouchText', 'Left card text'), text('formHeading', 'Form heading'), text('formSubheading', 'Form subheading'),
    text('mapEmbedUrl', 'Google Maps embed link'),
  ] },
  { id: 'enquiry', label: 'Enquiry texts', key: 'enquiryForm', fields: [
    text('modalSubtitle', 'Popup subtitle'), area('successMessage', 'Message after submitting'),
    area('whatsappTemplate', 'Visitor WhatsApp message', 'Use {property} and {location}.'),
  ] },
  { id: 'categories', label: 'Categories', key: 'categories', list: { titleKey: 'name', addLabel: 'Add category', fields: [
    text('name', 'Name', 'Listings are matched by this name.'), area('description', 'Description'), image('image', 'Tile picture'),
  ] } },
  { id: 'builders', label: 'Builders', key: 'builders', list: { titleKey: 'name', addLabel: 'Add builder', fields: [
    text('name', 'Name'), area('description', 'Description'),
  ] } },
  { id: 'pages', label: 'Page headings & text', key: 'pageText', fields: [
    text('searchHeading', 'Homepage search heading'), text('featuredSubtitle', 'Featured projects subtitle'),
    text('projectsBannerTitle', 'Projects page title'), area('projectsBannerText', 'Projects page text'),
    text('categoriesBannerTitle', 'Categories page title'), area('categoriesBannerText', 'Categories page text'),
    text('buildersBannerTitle', 'Builders page title'), area('buildersBannerText', 'Builders page text'),
    text('galleryHeading', 'Gallery heading'), text('videoHeading', 'Video heading'), text('videoRequestLabel', 'Button when there is no video'),
    text('floorPlanHeading', 'Floor plans heading'), text('priceListHeading', 'Price list heading'), text('faqHeading', 'FAQ heading'),
    text('emiHeading', 'EMI calculator heading'), text('relatedHeading', 'Related listings heading'),
    text('downloadHeading', 'Download banner heading'), area('downloadText', 'Download banner text'), text('downloadButton', 'Download button'),
  ] },
  { id: 'footer', label: 'Footer', key: 'footer', fields: [
    area('aboutText', 'About text'), area('disclaimerText', 'Disclaimer'), text('copyrightText', 'Copyright line'),
  ] },
  { id: 'legal', label: 'Terms & privacy', key: 'legal', fields: [
    list('terms', 'Terms & Conditions sections', { addLabel: 'Add section', fields: [text('title', 'Title'), area('body', 'Text')] }),
    list('privacy', 'Privacy Policy sections', { addLabel: 'Add section', fields: [text('title', 'Title'), area('body', 'Text')] }),
  ] },
  { id: 'units', label: 'Plot units', key: 'measurement', fields: [
    { key: 'bighaSqYards', label: 'Square yards in one Bigha', type: 'number', help: 'Bigha differs by region. Leave empty to not offer it.' },
    text('bighaRegion', 'Region name shown with Bigha'),
  ] },
  { id: 'email', label: 'Email settings', key: 'smtpConfig' },
];

const slugify = (value) => String(value).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

// Collage pictures are stored as plain links but edited as entries.
const toForm = (content) => ({
  ...content,
  buildingDreams: {
    ...content.buildingDreams,
    collageImages: (content.buildingDreams?.collageImages || []).map((url) => ({ image: url })),
  },
});

const toPayload = (form) => {
  const clean = (value) => {
    if (Array.isArray(value)) return value.filter((v) => v !== '').map(clean);
    if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, clean(v)]));
    return value;
  };
  const payload = clean(form);
  payload.buildingDreams.collageImages = payload.buildingDreams.collageImages.map((i) => i.image).filter(Boolean);
  payload.categories = payload.categories.map((c) => ({ ...c, slug: c.slug || slugify(c.name || '') }));
  payload.builders = payload.builders.map((b) => ({ ...b, slug: b.slug || slugify(b.name || '') }));
  payload.whyChooseUs.stats = payload.whyChooseUs.stats || [];
  if (payload.feedbackSection.reviews) {
    payload.feedbackSection.reviews = payload.feedbackSection.reviews.map((r) => ({ ...r, rating: Math.min(5, Math.max(1, Math.round(Number(r.rating)) || 5)) }));
  }
  payload.featuredSettings = undefined; // edited in the Featured Projects tab
  return payload;
};

const EmailSettings = ({ value = {}, onChange }) => {
  const set = (key) => (e) => onChange({ ...value, [key]: key === 'port' ? Number(e.target.value) : e.target.value });
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <Labeled label="SMTP Host (e.g. smtp.gmail.com)"><input value={value.host || ''} onChange={set('host')} className={inputClass} /></Labeled>
      <Labeled label="SMTP Port (587 or 465)"><input type="number" value={value.port || 587} onChange={set('port')} className={inputClass} /></Labeled>
      <Labeled label="SMTP Username / Email"><input value={value.user || ''} onChange={set('user')} autoComplete="off" className={inputClass} /></Labeled>
      <Labeled label="SMTP Password / App Password">
        <PasswordInput value={value.pass || ''} onChange={set('pass')} autoComplete="new-password" placeholder="Enter SMTP password" className={inputClass} />
      </Labeled>
      <Labeled label="From Name"><input value={value.fromName || ''} onChange={set('fromName')} className={inputClass} /></Labeled>
      <Labeled label="From Email"><input value={value.fromEmail || ''} onChange={set('fromEmail')} className={inputClass} /></Labeled>
      <p className="sm:col-span-2 text-[11px] text-slate-500">Anything filled here overrides the server settings.</p>
    </div>
  );
};

export const WebsiteCmsTab = ({ onSiteUpdated, onDirty }) => {
  const [content, setContent] = useState(null);
  const [active, setActive] = useState('brand');
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploads, setUploads] = useState(0);
  const [feedback, setFeedback] = useState({ text: '', error: false });
  const setBusy = useCallback((step) => setUploads((n) => n + step), []);

  const load = useCallback(async () => {
    try {
      const res = await api.get('/site-content/admin');
      setContent(toForm(res.data.content));
      setDirty(false);
    } catch (err) {
      setFeedback({ text: errorMessage(err, 'Could not load the website content'), error: true });
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => onDirty(dirty), [dirty, onDirty]);

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFeedback({ text: '', error: false });
    try {
      await api.put('/site-content', toPayload(content));
      await load();
      await onSiteUpdated();
      setFeedback({ text: 'Website updated. Changes are live.', error: false });
    } catch (err) {
      setFeedback({ text: errorMessage(err, 'Failed to update website settings'), error: true });
    } finally {
      setSaving(false);
    }
  };

  if (!content) {
    return <div className="p-8 text-center text-sm text-slate-500">{feedback.text || 'Loading website content...'}</div>;
  }

  const section = SECTIONS.find((s) => s.id === active);
  const update = (value) => {
    setContent((prev) => ({ ...prev, [section.key]: value }));
    setDirty(true);
  };
  const value = content[section.key];

  return (
    <UploadContext.Provider value={setBusy}>
      <form onSubmit={save} className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[#0B1E4B] font-heading">Website Content</h2>
            <p className="text-xs text-slate-500">Edit any section, then save once to publish all changes.</p>
          </div>
          <button type="submit" disabled={saving || uploads > 0 || !dirty} className="inline-flex items-center gap-2 bg-[#F39C12] hover:bg-[#D9820B] disabled:opacity-50 text-white text-sm font-semibold px-5 py-2.5 rounded shadow">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>{saving ? 'Saving...' : 'Save All Changes'}</span>
          </button>
        </div>

        {feedback.text && (
          <div role="status" className={`p-3 rounded text-xs border ${feedback.error ? 'bg-red-50 border-red-200 text-red-700' : 'bg-emerald-50 border-emerald-200 text-emerald-800'}`}>
            {feedback.text}
          </div>
        )}

        <div className="flex flex-col lg:flex-row gap-4">
          <nav aria-label="Content sections" className="flex lg:flex-col gap-1 overflow-x-auto lg:w-52 shrink-0">
            {SECTIONS.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setActive(s.id)}
                aria-current={active === s.id}
                className={`text-left whitespace-nowrap text-xs font-semibold px-3 py-2 rounded ${active === s.id ? 'bg-[#0B1E4B] text-white' : 'bg-white border border-slate-200 text-[#0B1E4B]'}`}
              >
                {s.label}
              </button>
            ))}
          </nav>

          <div className="flex-1 min-w-0 bg-white rounded-lg border border-slate-200 p-4 sm:p-5 space-y-4">
            <h3 className="font-bold text-sm text-[#0B1E4B] border-b pb-2">{section.label}</h3>
            {section.id === 'email' ? (
              <EmailSettings value={value} onChange={update} />
            ) : section.list ? (
              <ListEditor key={section.id} items={value || []} onChange={update} {...section.list} />
            ) : (
              <Fields
                key={section.id}
                value={value || {}}
                onChange={update}
                fields={section.fields.map((f) =>
                  f.type === 'images' ? { ...photos(f.key, f.label) } : f
                )}
              />
            )}
          </div>
        </div>
      </form>
    </UploadContext.Provider>
  );
};
