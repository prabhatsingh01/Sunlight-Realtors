import React, { useEffect, useState } from 'react';
import { ArrowUp, ArrowDown, Trash2, Loader2, Save } from 'lucide-react';
import { api, getMediaUrl, errorMessage } from '../../utils/api';
import { useSite } from '../../context/SiteContext';
import { Labeled, inputClass, move } from './fields';

const fromProperties = (properties) =>
  properties
    .filter((p) => p.featured)
    .sort((a, b) => (a.featuredOrder || 0) - (b.featuredOrder || 0))
    .map((p) => ({ id: p._id, visible: p.featuredVisible !== false }));

export const FeaturedTab = ({ properties, onRefresh, onDirty }) => {
  const { siteContent } = useSite();
  const settings = siteContent?.featuredSettings || {};
  const [items, setItems] = useState(() => fromProperties(properties));
  const [maxItems, setMaxItems] = useState(settings.maxItems || 6);
  const [heading, setHeading] = useState(settings.heading || '');
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState({ text: '', error: false });

  useEffect(() => onDirty(dirty), [dirty, onDirty]);
  useEffect(() => {
    if (!dirty) setItems(fromProperties(properties));
  }, [properties]); // eslint-disable-line react-hooks/exhaustive-deps

  const change = (next) => {
    setItems(next);
    setDirty(true);
  };
  const byId = new Map(properties.map((p) => [p._id, p]));
  const available = properties.filter((p) => !items.some((i) => i.id === p._id));
  const limit = Number(maxItems) || 0;

  const togglePublished = async (property) => {
    try {
      await api.put(`/properties/${property._id}`, { published: property.published === false });
      await onRefresh();
    } catch (err) {
      setNotice({ text: errorMessage(err, 'Could not change the listing'), error: true });
    }
  };

  const save = async () => {
    setNotice({ text: '', error: false });
    if (limit < 1 || limit > 24) return setNotice({ text: 'The maximum must be between 1 and 24', error: true });
    if (items.length > limit) return setNotice({ text: `Remove some projects or raise the maximum (${limit})`, error: true });
    setSaving(true);
    try {
      await api.put('/site-content', { featuredSettings: { heading, maxItems: limit } });
      await api.put('/properties/featured', { items: items.filter((i) => byId.has(i.id)) });
      setDirty(false);
      await onRefresh();
      setNotice({ text: 'Saved. The homepage and Feature Projects page now show this selection.', error: false });
    } catch (err) {
      setNotice({ text: errorMessage(err, 'Could not save'), error: true });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[#0B1E4B] font-heading">Featured Projects</h2>
          <p className="text-xs text-slate-500">Choose which projects appear on the homepage and the Feature Projects page, and in what order.</p>
        </div>
        <button type="button" onClick={save} disabled={saving} className="inline-flex items-center gap-2 bg-[#F39C12] hover:bg-[#D9820B] disabled:opacity-60 text-white text-sm font-semibold px-5 py-2.5 rounded">
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          {dirty ? 'Save changes' : 'Save'}
        </button>
      </div>

      {notice.text && (
        <div role="status" className={`p-3 rounded text-xs border ${notice.error ? 'bg-red-50 border-red-200 text-red-700' : 'bg-emerald-50 border-emerald-200 text-emerald-800'}`}>
          {notice.text}
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-lg p-4 grid sm:grid-cols-3 gap-4">
        <Labeled label="Section heading">
          <input value={heading} placeholder="Featured Projects" onChange={(e) => { setHeading(e.target.value); setDirty(true); }} className={inputClass} />
        </Labeled>
        <Labeled label="Maximum featured projects">
          <input type="number" min="1" max="24" value={maxItems} onChange={(e) => { setMaxItems(e.target.value); setDirty(true); }} className={inputClass} />
        </Labeled>
        <Labeled label={`Add a project (${items.length} of ${limit})`}>
          <select value="" disabled={items.length >= limit} onChange={(e) => change([...items, { id: e.target.value, visible: true }])} className={inputClass}>
            <option value="">{items.length >= limit ? 'Maximum reached' : 'Select a project...'}</option>
            {available.map((p) => (
              <option key={p._id} value={p._id}>{p.title}{p.published === false ? ' (unpublished)' : ''}</option>
            ))}
          </select>
        </Labeled>
      </div>

      {items.length === 0 ? (
        <p className="bg-white border border-slate-200 rounded-lg p-8 text-center text-xs text-slate-500">
          Nothing is featured, so the homepage section is hidden and the Feature Projects page is empty.
        </p>
      ) : (
        <ol className="space-y-2">
          {items.map((item, i) => {
            const p = byId.get(item.id);
            if (!p) return null;
            return (
              <li key={item.id} className="bg-white border border-slate-200 rounded-lg p-3 flex flex-wrap items-center gap-3">
                <span className="w-6 text-center text-sm font-bold text-[#F39C12]">{i + 1}</span>
                <img src={getMediaUrl(p.coverImage)} alt="" loading="lazy" className="w-14 h-11 object-contain bg-slate-100 rounded border" />
                <div className="flex-1 min-w-[140px]">
                  <p className="text-sm font-bold text-[#0B1E4B]">{p.title}</p>
                  <p className="text-[11px] text-slate-500">
                    {p.location}
                    {p.published === false && <span className="ml-2 text-red-600 font-semibold">Unpublished listing: not shown</span>}
                  </p>
                </div>
                <label className="flex items-center gap-1.5 text-xs">
                  <input type="checkbox" checked={item.visible} onChange={(e) => change(items.map((it, n) => (n === i ? { ...it, visible: e.target.checked } : it)))} />
                  Show on homepage
                </label>
                {p.published === false && (
                  <button type="button" onClick={() => togglePublished(p)} className="text-xs font-semibold underline">Publish listing</button>
                )}
                <span className="flex gap-1">
                  <button type="button" disabled={i === 0} onClick={() => change(move(items, i, i - 1))} aria-label={`Move ${p.title} up`} className="p-1.5 border rounded disabled:opacity-30">
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button type="button" disabled={i === items.length - 1} onClick={() => change(move(items, i, i + 1))} aria-label={`Move ${p.title} down`} className="p-1.5 border rounded disabled:opacity-30">
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button type="button" onClick={() => change(items.filter((_, n) => n !== i))} aria-label={`Remove ${p.title}`} className="p-1.5 border border-red-200 text-red-600 rounded">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </span>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
};
