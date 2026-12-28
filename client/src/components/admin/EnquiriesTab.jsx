import React, { useMemo, useState } from 'react';
import { Send, Mail, Loader2, Phone, Clock, Paperclip, X, Download, CalendarDays } from 'lucide-react';
import { api, errorMessage } from '../../utils/api';
import { uploadFile, checkFile, formatSize, DOCUMENT_ACCEPT } from '../../utils/upload';
import { Modal } from '../Modal';
import { WhatsAppIcon } from '../WhatsAppIcon';
import { inputClass, Labeled } from './fields';

const MEDIA_ID = /^\/api\/media\/([0-9a-f-]{36})\/(.+)$/;
const MAX_TOTAL = 18 * 1024 * 1024;

const download = async (file) => {
  try {
    const res = await api.get(file.url.replace(/^\/api/, ''), { responseType: 'blob', timeout: 120000 });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(res.data);
    link.download = file.name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10000);
  } catch {
    window.alert('This file is no longer available.');
  }
};

// Uploaded brochure and floor plans of the enquired property, ready to attach.
const propertyDocuments = (property) =>
  !property
    ? []
    : [
        { url: property.floorPlanBrochureUrl, label: 'Brochure' },
        ...(property.floorPlans || []).map((p, i) => ({ url: p.url, label: p.title || `Floor plan ${i + 1}` })),
      ]
        .map((d) => {
          const match = MEDIA_ID.exec(d.url || '');
          return match && { id: match[1], name: decodeURIComponent(match[2]), label: d.label };
        })
        .filter(Boolean);

const ReplyModal = ({ enquiry, property, channel: initialChannel, smtpConfigured, onClose, onSent }) => {
  const about = enquiry.propertyTitle ? ` for ${enquiry.propertyTitle}` : '';
  const [channel, setChannel] = useState(initialChannel);
  const [subject, setSubject] = useState(`Re: Your Inquiry${about} [${enquiry.reference}] — Sunlight Realtors`);
  const [email, setEmail] = useState(
    `Thank you for contacting Sunlight Realtors.\n\nRegarding your inquiry${about} (reference ${enquiry.reference}), our property advisor will share the details you asked for.\n\nPlease let us know a convenient time for a call or site visit.`
  );
  const [whatsapp, setWhatsapp] = useState(
    `Hello ${enquiry.fullName}, this is Sunlight Realtors regarding your enquiry ${enquiry.reference}${about}. `
  );
  const [files, setFiles] = useState([]);
  const [picked, setPicked] = useState([]);
  const [busy, setBusy] = useState('');
  const [result, setResult] = useState({ text: '', tone: '' });
  const documents = propertyDocuments(property);

  const addFiles = (e) => {
    const chosen = Array.from(e.target.files || []);
    e.target.value = '';
    const problem =
      chosen.map((f) => checkFile(f, DOCUMENT_ACCEPT) || (f.size > 15 * 1024 * 1024 ? `${f.name} is over 15 MB` : '')).find(Boolean) ||
      ([...files.map((f) => f.file), ...chosen].reduce((s, f) => s + f.size, 0) > MAX_TOTAL ? 'Attachments are over 18 MB in total' : '');
    if (problem) return setResult({ text: problem, tone: 'error' });
    setResult({ text: '', tone: '' });
    setFiles((prev) => [...prev, ...chosen.map((file) => ({ file }))]);
  };

  // Files go to private storage only when sending, so removing one before that stores nothing.
  const attachmentIds = async () => {
    const ids = [...picked];
    for (const item of files) {
      if (!item.id) {
        setBusy(`Uploading ${item.file.name}...`);
        item.id = (await uploadFile(item.file, { visibility: 'private' })).id;
      }
      ids.push(item.id);
    }
    return ids;
  };

  const send = async (e) => {
    e.preventDefault();
    setResult({ text: '', tone: '' });
    // Opened now, during the click, so the browser does not block it as a pop-up.
    const chat = channel === 'whatsapp' ? window.open('', '_blank') : null;
    if (chat) chat.opener = null;
    setBusy('Preparing...');
    try {
      const ids = await attachmentIds();
      setBusy('Sending...');
      if (channel === 'email') {
        const res = await api.post(`/enquiries/${enquiry._id}/reply`, { subject, body: email, attachmentIds: ids }, { timeout: 120000 });
        setResult({ text: res.data.message, tone: res.data.mailResult.sent ? 'ok' : 'warn' });
      } else {
        const res = await api.post(`/enquiries/${enquiry._id}/whatsapp`, { message: whatsapp, attachmentIds: ids });
        if (chat) chat.location.href = res.data.url;
        setResult({ text: res.data.message, tone: 'warn', url: res.data.url });
      }
      await onSent();
    } catch (err) {
      chat?.close();
      setResult({ text: errorMessage(err, 'Could not send. Please try again.'), tone: 'error' });
      if (err.response?.data?.enquiry) await onSent();
    } finally {
      setBusy('');
    }
  };

  const tones = {
    ok: 'bg-emerald-50 border-emerald-200 text-emerald-800',
    warn: 'bg-amber-50 border-amber-200 text-amber-900',
    error: 'bg-red-50 border-red-200 text-red-700',
  };

  return (
    <Modal title={`Reply to ${enquiry.fullName} · ${enquiry.reference}`} onClose={onClose} className="max-w-xl">
      <div className="flex border-b border-slate-200" role="tablist">
        {[['email', 'Email', Mail], ['whatsapp', 'WhatsApp', WhatsAppIcon]].map(([id, label, Icon]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={channel === id}
            onClick={() => { setChannel(id); setResult({ text: '', tone: '' }); }}
            className={`flex-1 inline-flex items-center justify-center gap-2 py-3 text-xs font-bold border-b-2 ${channel === id ? 'border-[#F39C12] text-[#0B1E4B]' : 'border-transparent text-slate-500'}`}
          >
            <Icon className="w-4 h-4" /> {label}
          </button>
        ))}
      </div>
      <form onSubmit={send} className="p-5 space-y-4">
        <p className="text-xs text-slate-600">
          {channel === 'email' ? `To: ${enquiry.email}` : `To: ${enquiry.mobileNumber}. WhatsApp opens with this text; you press Send there.`}
          {enquiry.propertyTitle && <><br />Property: {enquiry.propertyTitle}</>}
        </p>
        {channel === 'email' && !smtpConfigured && (
          <p className={`p-3 rounded border text-xs ${tones.warn}`}>Email is not set up, so a reply will be saved but not sent.</p>
        )}
        {channel === 'email' ? (
          <>
            <Labeled label="Email Subject"><input required value={subject} onChange={(e) => setSubject(e.target.value)} className={inputClass} /></Labeled>
            <Labeled label="Message"><textarea required rows={7} value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} /></Labeled>
          </>
        ) : (
          <Labeled label="WhatsApp message"><textarea required rows={5} value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} className={inputClass} /></Labeled>
        )}

        <div className="space-y-2">
          <span className="block text-xs font-semibold">
            Attachments {channel === 'whatsapp' && '(added to the message as private links that expire in 7 days)'}
          </span>
          {documents.map((d) => (
            <label key={d.id} className="flex items-center gap-2 text-xs">
              <input type="checkbox" checked={picked.includes(d.id)} onChange={(e) => setPicked(e.target.checked ? [...picked, d.id] : picked.filter((x) => x !== d.id))} />
              {d.label} <span className="text-slate-400">({d.name})</span>
            </label>
          ))}
          {files.map((item, i) => (
            <div key={`${item.file.name}-${i}`} className="flex items-center gap-2 text-xs bg-slate-50 border border-slate-200 rounded px-2 py-1.5">
              <Paperclip className="w-3.5 h-3.5 text-[#F39C12] shrink-0" />
              <span className="truncate flex-1">{item.file.name}</span>
              <span className="text-slate-400 shrink-0">{formatSize(item.file.size)}</span>
              <button type="button" onClick={() => setFiles(files.filter((_, n) => n !== i))} aria-label={`Remove ${item.file.name}`}>
                <X className="w-3.5 h-3.5 text-red-600" />
              </button>
            </div>
          ))}
          <span className="relative inline-flex items-center gap-1.5 border border-slate-300 rounded px-3 py-2 text-xs font-semibold cursor-pointer hover:bg-slate-50">
            <Paperclip className="w-3.5 h-3.5" /> Add files (PDF, Word, Excel, images)
            <input type="file" multiple accept={DOCUMENT_ACCEPT} onChange={addFiles} aria-label="Add attachments" className="absolute inset-0 opacity-0 cursor-pointer" />
          </span>
        </div>

        {result.text && (
          <div role="status" className={`p-3 rounded border text-xs ${tones[result.tone]}`}>
            {result.text}
            {result.url && <> <a href={result.url} target="_blank" rel="noreferrer" className="underline font-semibold">Open WhatsApp again</a></>}
          </div>
        )}

        <div className="flex justify-end gap-3">
          <button type="button" onClick={onClose} className="px-4 py-2 border border-slate-300 rounded text-xs font-semibold">Close</button>
          <button type="submit" disabled={Boolean(busy)} className={`inline-flex items-center gap-2 text-white px-5 py-2 rounded text-xs font-bold disabled:opacity-60 ${channel === 'email' ? 'bg-[#F39C12] hover:bg-[#D9820B]' : 'bg-[#25D366] hover:bg-[#1ebe5d]'}`}>
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            <span>{busy || (channel === 'email' ? 'Send Email Reply' : 'Open in WhatsApp')}</span>
          </button>
        </div>
      </form>
    </Modal>
  );
};

const PAGE_SIZE = 8;

export const EnquiriesTab = ({ enquiries, properties, smtpConfigured, onRefresh }) => {
  const [reply, setReply] = useState(null);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [propertyId, setPropertyId] = useState('all');
  const [page, setPage] = useState(1);
  const [error, setError] = useState('');
  const byId = new Map(properties.map((p) => [p._id, p]));

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enquiries.filter(
      (e) =>
        (status === 'all' || e.status === status) &&
        (propertyId === 'all' || (e.propertyId || '') === propertyId) &&
        (!q || [e.reference, e.fullName, e.email, e.mobileNumber, e.propertyTitle, e.message].some((v) => String(v || '').toLowerCase().includes(q)))
    );
  }, [enquiries, search, status, propertyId]);
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pageCount);
  const enquiredProperties = [...new Map(enquiries.filter((e) => e.propertyId).map((e) => [e.propertyId, e.propertyTitle])).entries()];

  const setStatusOf = async (id, next) => {
    setError('');
    try {
      await api.patch(`/enquiries/${id}/status`, { status: next });
      await onRefresh();
    } catch (err) {
      setError(errorMessage(err, 'Could not change the status'));
    }
  };

  const filterBy = (set) => (e) => {
    set(e.target.value);
    setPage(1);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[#0B1E4B] font-heading">Customer Enquiries</h2>
          <p className="text-xs text-slate-500">Reply by email with attachments, or through WhatsApp.</p>
        </div>
        <span className={`text-xs font-semibold px-3 py-1.5 rounded border ${smtpConfigured ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-amber-50 border-amber-200 text-amber-800'}`}>
          {smtpConfigured ? 'Email delivery is set up' : 'Email not set up (Website Content > Email settings)'}
        </span>
      </div>

      <div className="flex flex-wrap gap-3">
        <input value={search} onChange={filterBy(setSearch)} placeholder="Search name, phone, email or reference" aria-label="Search enquiries" className={`${inputClass} sm:w-72`} />
        <select value={status} onChange={filterBy(setStatus)} aria-label="Filter by status" className={`${inputClass} sm:w-40`}>
          <option value="all">All statuses</option>
          <option value="new">New</option>
          <option value="replied">Replied</option>
          <option value="closed">Closed</option>
        </select>
        <select value={propertyId} onChange={filterBy(setPropertyId)} aria-label="Filter by property" className={`${inputClass} sm:w-64`}>
          <option value="all">All properties</option>
          {enquiredProperties.map(([id, title]) => <option key={id} value={id}>{title}</option>)}
        </select>
      </div>
      {error && <p role="alert" className="text-xs text-red-600">{error}</p>}

      {filtered.length === 0 ? (
        <div className="bg-white rounded-lg border border-slate-200 p-12 text-center text-sm text-slate-500">
          {enquiries.length ? 'No enquiries match.' : 'No customer enquiries yet.'}
        </div>
      ) : (
        filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE).map((enq) => {
          const property = byId.get(enq.propertyId);
          return (
            <article key={enq._id} className="bg-white rounded-lg border border-slate-200 p-4 sm:p-5 shadow-sm space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-bold text-[#0B1E4B]">{enq.fullName}</h3>
                    <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${enq.status === 'replied' ? 'bg-emerald-100 text-emerald-700' : enq.status === 'closed' ? 'bg-slate-200 text-slate-700' : 'bg-amber-100 text-[#D9820B]'}`}>
                      {enq.status}
                    </span>
                    <span className="text-[11px] font-mono text-slate-500">{enq.reference}</span>
                  </div>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1 break-all"><Mail className="w-3.5 h-3.5 text-[#F39C12]" /> {enq.email}</span>
                    <span className="inline-flex items-center gap-1"><Phone className="w-3.5 h-3.5 text-[#F39C12]" /> {enq.mobileNumber}</span>
                    <span className="inline-flex items-center gap-1 text-slate-400"><Clock className="w-3.5 h-3.5" /> {new Date(enq.createdAt).toLocaleString()}</span>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <select value={enq.status} onChange={(e) => setStatusOf(enq._id, e.target.value)} aria-label={`Status of ${enq.reference}`} className="text-xs border border-slate-300 rounded px-2.5 py-2 bg-white">
                    <option value="new">New</option>
                    <option value="replied">Replied</option>
                    <option value="closed">Closed</option>
                  </select>
                  <button type="button" onClick={() => setReply({ enq, channel: 'email' })} className="inline-flex items-center gap-1.5 bg-[#0B1E4B] hover:bg-[#162F6A] text-white text-xs font-semibold px-3 py-2 rounded">
                    <Send className="w-3.5 h-3.5 text-[#F39C12]" /> Email
                  </button>
                  <button type="button" onClick={() => setReply({ enq, channel: 'whatsapp' })} className="inline-flex items-center gap-1.5 bg-[#25D366] hover:bg-[#1ebe5d] text-white text-xs font-semibold px-3 py-2 rounded">
                    <WhatsAppIcon className="w-3.5 h-3.5" /> WhatsApp
                  </button>
                </div>
              </div>

              <dl className="grid sm:grid-cols-3 gap-2 text-xs bg-[#FDF6EB] border border-amber-100 rounded p-3">
                <div>
                  <dt className="text-slate-500">Property / project</dt>
                  <dd className="font-semibold text-[#0B1E4B]">
                    {property ? <a href={`/property/${property.slug}`} target="_blank" rel="noreferrer" className="underline">{property.title}</a> : enq.propertyTitle || 'General enquiry'}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Property ID</dt>
                  <dd className="font-mono break-all">{enq.propertyId || '—'}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Source</dt>
                  <dd>{enq.sourcePage}</dd>
                </div>
              </dl>
              {enq.visitDate && (
                <p className="text-xs font-semibold text-[#0B1E4B] inline-flex items-center gap-1.5">
                  <CalendarDays className="w-4 h-4 text-[#F39C12]" /> Visit requested: {enq.visitDate} · {enq.visitMode}
                </p>
              )}
              {enq.message && <p className="text-sm text-slate-700 bg-slate-50 p-3 rounded border border-slate-100 whitespace-pre-line">{enq.message}</p>}

              {(enq.replies || []).length > 0 && (
                <div className="pt-2 border-t border-slate-100 space-y-2">
                  <p className="text-[11px] font-bold uppercase text-slate-500">Communication history ({enq.replies.length})</p>
                  {enq.replies.map((rep, i) => (
                    <div key={i} className="bg-slate-50 border border-slate-200 rounded p-3 text-xs space-y-1">
                      <div className="flex flex-wrap justify-between gap-2 font-semibold text-[#0B1E4B]">
                        <span>{rep.channel === 'whatsapp' ? `WhatsApp to ${rep.sentTo}` : `Email: ${rep.subject}`}</span>
                        <span className={`text-[11px] ${rep.deliveryMode === 'smtp' ? 'text-emerald-700' : 'text-amber-700'}`}>
                          {rep.deliveryMode === 'smtp' ? 'Sent by email' : rep.channel === 'whatsapp' ? 'Opened in WhatsApp (delivery unknown)' : 'NOT sent'} · {new Date(rep.sentAt).toLocaleString()}
                        </span>
                      </div>
                      <p className="text-slate-700 whitespace-pre-line">{rep.body}</p>
                      {(rep.attachments || []).map((file) => (
                        <button key={file.id} type="button" onClick={() => download(file)} className="mr-3 inline-flex items-center gap-1 text-[#0B1E4B] underline">
                          <Download className="w-3 h-3" /> {file.name} ({formatSize(file.size)})
                        </button>
                      ))}
                    </div>
                  ))}
                </div>
              )}
            </article>
          );
        })
      )}

      {pageCount > 1 && (
        <div className="flex items-center justify-end gap-3 text-xs">
          <button type="button" disabled={current === 1} onClick={() => setPage(current - 1)} className="px-3 py-1.5 border rounded bg-white disabled:opacity-40">Previous</button>
          <span>Page {current} of {pageCount}</span>
          <button type="button" disabled={current === pageCount} onClick={() => setPage(current + 1)} className="px-3 py-1.5 border rounded bg-white disabled:opacity-40">Next</button>
        </div>
      )}

      {reply && (
        <ReplyModal
          enquiry={reply.enq}
          property={byId.get(reply.enq.propertyId)}
          channel={reply.channel}
          smtpConfigured={smtpConfigured}
          onClose={() => setReply(null)}
          onSent={onRefresh}
        />
      )}
    </div>
  );
};
