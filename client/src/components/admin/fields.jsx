import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { Upload, Trash2, ArrowUp, ArrowDown, Plus, FileText, Loader2, Eye, EyeOff } from 'lucide-react';
import { api, getMediaUrl, errorMessage } from '../../utils/api';
import { uploadFile, optimizeImage, checkFile, IMAGE_ACCEPT, VIDEO_ACCEPT, PDF_ACCEPT } from '../../utils/upload';

// Lets a form disable Save while any of its files are still uploading.
export const UploadContext = createContext(() => {});

export const inputClass =
  'w-full px-3 py-2 border border-slate-300 rounded text-xs bg-white focus:outline-none focus:border-[#0B1E4B]';
const smallButton =
  'inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-1.5 rounded border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-40';

export const Labeled = ({ label, help, children, className = '' }) => (
  <label className={`block ${className}`}>
    <span className="block text-xs font-semibold text-slate-700 mb-1">{label}</span>
    {children}
    {help && <span className="block text-[11px] text-slate-500 mt-1">{help}</span>}
  </label>
);

// A button that picks files, uploads them with progress and reports each result.
export const UploadButton = ({ accept, multiple, onUploaded, children = 'Upload', visibility }) => {
  const [progress, setProgress] = useState(null);
  const [error, setError] = useState('');
  const [done, setDone] = useState('');
  const setBusy = useContext(UploadContext);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const pick = async (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!files.length) return;
    setError('');
    setDone('');
    // Pictures for the website are resized first; documents are sent exactly as chosen.
    const pictures = accept.startsWith(IMAGE_ACCEPT);
    const problems = [];
    let uploaded = 0;
    setBusy(1);
    try {
      // One bad file must not stop the others.
      for (const [i, file] of files.entries()) {
        const problem = checkFile(file, accept);
        if (problem) {
          problems.push(problem);
          continue;
        }
        setProgress({ pct: 0, label: files.length > 1 ? `${i + 1}/${files.length}` : '' });
        try {
          const ready = pictures ? await optimizeImage(file) : file;
          const saved = await uploadFile(ready, {
            visibility,
            onProgress: (pct) => mounted.current && setProgress((p) => p && { ...p, pct }),
          });
          await onUploaded(saved, ready);
          uploaded += 1;
        } catch (err) {
          problems.push(errorMessage(err, `${file.name}: upload failed. Check your connection and try again.`));
        }
      }
      if (uploaded) setDone(`Uploaded ${uploaded === 1 ? '1 file' : `${uploaded} files`}. Press Save to show ${uploaded === 1 ? 'it' : 'them'} on the website.`);
      if (problems.length) setError(problems.join(' · '));
    } finally {
      setBusy(-1);
      setProgress(null);
    }
  };

  return (
    <span className="inline-flex flex-col gap-1">
      <span className={`relative inline-flex w-fit items-center gap-1.5 bg-[#0B1E4B] text-white text-xs font-semibold px-3 py-2 rounded ${progress ? 'opacity-70' : 'cursor-pointer hover:bg-[#162F6A]'}`}>
        {progress ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
        {progress ? `Uploading ${progress.label} ${progress.pct}%` : children}
        <input
          type="file"
          accept={accept}
          multiple={multiple}
          disabled={Boolean(progress)}
          onChange={pick}
          aria-label={typeof children === 'string' ? children : 'Upload'}
          className="absolute inset-0 opacity-0 cursor-pointer disabled:cursor-wait"
        />
      </span>
      {progress && (
        <span className="block h-1 w-40 bg-slate-200 rounded overflow-hidden">
          <span className="block h-full bg-[#F39C12]" style={{ width: `${progress.pct}%` }} />
        </span>
      )}
      {error && <span role="alert" className="text-[11px] text-red-600 max-w-xs">{error}</span>}
      {done && <span role="status" className="text-[11px] text-emerald-700 max-w-xs">{done}</span>}
    </span>
  );
};

const ACCEPTS = { image: IMAGE_ACCEPT, video: VIDEO_ACCEPT, pdf: PDF_ACCEPT };

export const Preview = ({ url, kind }) => {
  if (!url) return <span className="text-[11px] text-slate-400">No file yet</span>;
  if (kind === 'video' && (url.startsWith('/api/media/') || /\.(mp4|webm)(\?|$)/i.test(url))) {
    return <video src={getMediaUrl(url)} controls preload="metadata" className="w-56 max-w-full rounded border bg-black" />;
  }
  if (kind === 'image') return <img src={getMediaUrl(url)} alt="" loading="lazy" className="w-24 h-16 object-contain bg-slate-100 rounded border" />;
  return (
    <a href={getMediaUrl(url)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B1E4B] underline break-all">
      <FileText className="w-4 h-4 text-[#F39C12] shrink-0" /> {kind === 'video' ? 'Open video link' : 'Preview file'}
    </a>
  );
};

// One file: preview, upload or replace, remove, or paste a link.
export const MediaField = ({ label, value, onChange, kind = 'image', allowUrl = true, help }) => (
  <div className="space-y-2">
    <span className="block text-xs font-semibold text-slate-700">{label}</span>
    <div className="flex flex-wrap items-center gap-3">
      <Preview url={value} kind={kind} />
      <UploadButton accept={ACCEPTS[kind]} onUploaded={(file) => onChange(file.url)}>
        {value ? 'Replace' : 'Upload'}
      </UploadButton>
      {value && (
        <button type="button" onClick={() => onChange('')} className={`${smallButton} text-red-600`}>
          <Trash2 className="w-3 h-3" /> Remove
        </button>
      )}
    </div>
    {allowUrl && (
      <input value={value || ''} onChange={(e) => onChange(e.target.value)} placeholder="or paste a link" aria-label={`${label} link`} className={inputClass} />
    )}
    {help && <span className="block text-[11px] text-slate-500">{help}</span>}
  </div>
);

export const move = (list, from, to) => {
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
};

// Renders form fields described as data. `value` is an object; each change returns a new one.
export const Fields = ({ fields, value, onChange }) => (
  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
    {fields.map((field) => {
      const current = value?.[field.key];
      const set = (next) => onChange({ ...value, [field.key]: next });
      const wide = ['textarea', 'lines', 'image', 'video', 'pdf', 'list', 'images'].includes(field.type) ? 'sm:col-span-2' : '';

      if (['image', 'video', 'pdf'].includes(field.type)) {
        return (
          <div key={field.key} className={wide}>
            <MediaField label={field.label} help={field.help} kind={field.type} value={current} onChange={set} />
          </div>
        );
      }
      if (field.type === 'list') {
        return (
          <div key={field.key} className={wide}>
            <span className="block text-xs font-semibold text-slate-700 mb-1">{field.label}</span>
            <ListEditor items={current || []} onChange={set} {...field.list} />
          </div>
        );
      }
      return (
        <Labeled key={field.key} label={field.label} help={field.help} className={wide}>
          {field.type === 'textarea' ? (
            <textarea rows={field.rows || 3} value={current || ''} onChange={(e) => set(e.target.value)} className={inputClass} />
          ) : field.type === 'lines' ? (
            <textarea rows={field.rows || 4} value={(current || []).join('\n')} onChange={(e) => set(e.target.value.split('\n'))} className={inputClass} />
          ) : field.type === 'select' ? (
            <select value={current ?? field.options[0][0]} onChange={(e) => set(e.target.value)} className={inputClass}>
              {field.options.map(([v, l]) => (
                <option key={v} value={v}>{l}</option>
              ))}
            </select>
          ) : (
            <input type={field.type || 'text'} value={current ?? ''} onChange={(e) => set(e.target.value)} className={inputClass} />
          )}
        </Labeled>
      );
    })}
  </div>
);

// Add, edit, reorder, show/hide and delete the entries of a list.
export const ListEditor = ({ items, onChange, fields, addLabel = 'Add entry', titleKey = 'title', publishable = true }) => (
  <div className="space-y-3">
    {items.map((item, index) => {
      const hidden = item.published === false;
      const name = item[titleKey] || `Entry ${index + 1}`;
      return (
        <div key={index} className={`border rounded-lg p-3 space-y-3 ${hidden ? 'bg-slate-100 border-slate-300' : 'bg-slate-50 border-slate-200'}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#0B1E4B] truncate max-w-[60%]">
              {index + 1}. {name} {hidden && <span className="text-slate-500 font-normal">(unpublished)</span>}
            </span>
            <span className="flex gap-1">
              <button type="button" disabled={index === 0} onClick={() => onChange(move(items, index, index - 1))} className={smallButton} aria-label={`Move ${name} up`}>
                <ArrowUp className="w-3 h-3" />
              </button>
              <button type="button" disabled={index === items.length - 1} onClick={() => onChange(move(items, index, index + 1))} className={smallButton} aria-label={`Move ${name} down`}>
                <ArrowDown className="w-3 h-3" />
              </button>
              {publishable && (
                <button type="button" onClick={() => onChange(items.map((it, i) => (i === index ? { ...it, published: hidden } : it)))} className={smallButton}>
                  {hidden ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />} {hidden ? 'Publish' : 'Unpublish'}
                </button>
              )}
              <button
                type="button"
                onClick={() => window.confirm(`Delete "${name}"?`) && onChange(items.filter((_, i) => i !== index))}
                className={`${smallButton} text-red-600`}
                aria-label={`Delete ${name}`}
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </span>
          </div>
          <Fields fields={fields} value={item} onChange={(next) => onChange(items.map((it, i) => (i === index ? next : it)))} />
        </div>
      );
    })}
    <button type="button" onClick={() => onChange([...items, {}])} className={smallButton}>
      <Plus className="w-3 h-3" /> {addLabel}
    </button>
  </div>
);
