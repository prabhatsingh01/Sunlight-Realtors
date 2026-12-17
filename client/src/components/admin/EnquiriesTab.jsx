import React, { useState } from 'react';
import { Send, CheckCircle2, Mail, X, Loader2, Phone, Clock } from 'lucide-react';
import { api } from '../../utils/api';

export const EnquiriesTab = ({ enquiries, smtpConfigured, onRefresh }) => {
  const [selected, setSelected] = useState(null);
  const [subject, setSubject] = useState('');
  const [replyBody, setReplyBody] = useState('');
  const [sending, setSending] = useState(false);
  const [statusFeedback, setStatusFeedback] = useState('');

  const openReply = (enq) => {
    setSelected(enq);
    setSubject(
      enq.propertyTitle
        ? `Re: Your Inquiry for ${enq.propertyTitle} — Sunlight Realtors`
        : 'Re: Your Property Inquiry — Sunlight Realtors'
    );
    setReplyBody(
      `Thank you for contacting Sunlight Realtors.\n\nRegarding your inquiry${
        enq.propertyTitle ? ` for ${enq.propertyTitle}` : ''
      }, our senior property advisor will share the complete brochure, floor plans, and current price list.\n\nPlease let us know a convenient time for a call or site visit.`
    );
    setStatusFeedback('');
  };

  const handleSendReply = async (e) => {
    e.preventDefault();
    if (!selected) return;
    setSending(true);
    setStatusFeedback('');
    try {
      const res = await api.post(`/enquiries/${selected._id}/reply`, {
        subject,
        body: replyBody,
      });
      setStatusFeedback(res.data.message || 'Reply processed successfully!');
      await onRefresh();
    } catch (err) {
      setStatusFeedback(err.response?.data?.message || 'Failed to send reply');
    } finally {
      setSending(false);
    }
  };

  const handleStatusChange = async (id, status) => {
    await api.patch(`/enquiries/${id}/status`, { status });
    await onRefresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[#0B1E4B] font-heading">Customer Enquiries &amp; SMTP Reply</h2>
          <p className="text-xs text-slate-500">
            View website inquiries &amp; floor plan requests and reply directly via SMTP email.
          </p>
        </div>
        <span
          className={`text-xs font-semibold px-3 py-1.5 rounded border ${
            smtpConfigured
              ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
              : 'bg-amber-50 border-amber-200 text-amber-800'
          }`}
        >
          {smtpConfigured
            ? 'SMTP Ready (Live Email Delivery Enabled)'
            : 'SMTP Credentials Not Set (Configure in Update Website > SMTP or server/.env)'}
        </span>
      </div>

      {enquiries.length === 0 ? (
        <div className="bg-white rounded-lg border border-slate-200 p-12 text-center text-sm text-slate-500">
          No customer enquiries yet. Inquiries submitted on Contact Us or Floor Plan forms appear here immediately.
        </div>
      ) : (
        <div className="space-y-4">
          {enquiries.map((enq) => (
            <div key={enq._id} className="bg-white rounded-lg border border-slate-200 p-5 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-bold text-[#0B1E4B] text-base">{enq.fullName}</h3>
                    <span
                      className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                        enq.status === 'replied'
                          ? 'bg-emerald-100 text-emerald-700'
                          : enq.status === 'closed'
                          ? 'bg-slate-200 text-slate-700'
                          : 'bg-amber-100 text-[#D9820B]'
                      }`}
                    >
                      {enq.status}
                    </span>
                    <span className="text-[11px] text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                      {enq.sourcePage}
                      {enq.propertyTitle ? ` • ${enq.propertyTitle}` : ''}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 pt-1">
                    <span className="inline-flex items-center gap-1">
                      <Mail className="w-3.5 h-3.5 text-[#F39C12]" /> {enq.email}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Phone className="w-3.5 h-3.5 text-[#F39C12]" /> {enq.mobileNumber}
                    </span>
                    <span className="inline-flex items-center gap-1 text-slate-400">
                      <Clock className="w-3.5 h-3.5" /> {new Date(enq.createdAt).toLocaleString()}
                    </span>
                  </div>
                  {enq.message && (
                    <p className="text-sm text-slate-700 mt-2 bg-slate-50 p-3 rounded border border-slate-100">
                      {enq.message}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <select
                    value={enq.status}
                    onChange={(e) => handleStatusChange(enq._id, e.target.value)}
                    className="text-xs border border-slate-300 rounded px-2.5 py-2 bg-white"
                  >
                    <option value="new">New</option>
                    <option value="replied">Replied</option>
                    <option value="closed">Closed</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => openReply(enq)}
                    className="inline-flex items-center gap-1.5 bg-[#0B1E4B] hover:bg-[#162F6A] text-white text-xs font-semibold px-4 py-2 rounded"
                  >
                    <Send className="w-3.5 h-3.5 text-[#F39C12]" />
                    <span>Reply via SMTP</span>
                  </button>
                </div>
              </div>

              {(enq.replies || []).length > 0 && (
                <div className="mt-4 pt-3 border-t border-slate-100 space-y-2">
                  <p className="text-[11px] font-bold uppercase text-slate-500">Sent Replies ({enq.replies.length})</p>
                  {enq.replies.map((rep, idx) => (
                    <div key={idx} className="bg-emerald-50/60 border border-emerald-100 rounded p-3 text-xs">
                      <div className="flex justify-between font-semibold text-[#0B1E4B]">
                        <span>Subject: {rep.subject}</span>
                        <span className="text-[11px] text-emerald-700">
                          {rep.deliveryMode?.toUpperCase()} • {new Date(rep.sentAt).toLocaleString()}
                        </span>
                      </div>
                      <p className="text-slate-700 mt-1 whitespace-pre-line">{rep.body}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* SMTP Reply Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg max-w-xl w-full shadow-2xl overflow-hidden">
            <div className="bg-[#0B1E4B] text-white px-6 py-4 flex items-center justify-between border-b-4 border-[#F39C12]">
              <div>
                <h3 className="font-bold font-heading">Reply to {selected.fullName}</h3>
                <p className="text-xs text-slate-300">Recipient: {selected.email}</p>
              </div>
              <button type="button" onClick={() => setSelected(null)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSendReply} className="p-6 space-y-4">
              {statusFeedback && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{statusFeedback}</span>
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold mb-1">Email Subject</label>
                <input
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Message Body</label>
                <textarea
                  required
                  rows={6}
                  value={replyBody}
                  onChange={(e) => setReplyBody(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded text-sm"
                />
              </div>
              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="px-4 py-2 border border-slate-300 rounded text-xs font-semibold"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={sending}
                  className="inline-flex items-center gap-2 bg-[#F39C12] hover:bg-[#D9820B] text-white px-5 py-2 rounded text-xs font-bold"
                >
                  {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  <span>{sending ? 'Sending...' : 'Send Email Reply'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
