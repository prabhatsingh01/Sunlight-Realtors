const { ADMIN_EMAIL } = require('../config/adminAccount');
const { sendEmail } = require('./mailer');

const escapeHtml = (value) =>
  String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// Emails a new website enquiry to the office inbox. "Reply" in the mail app goes to the visitor.
// A mail problem is only logged: the enquiry is already saved and the visitor should not see an error.
const notifyNewEnquiry = async (enquiry, dbSmtpConfig) => {
  const rows = [
    ['Reference', enquiry.reference || '-'],
    ['Name', enquiry.fullName],
    ['Email', enquiry.email],
    ['Mobile', enquiry.mobileNumber],
    ['Property', enquiry.propertyTitle || '-'],
    ['Property ID', enquiry.propertyId || '-'],
    ['Visit requested', enquiry.visitDate ? `${enquiry.visitDate} (${enquiry.visitMode})` : '-'],
    ['Page', enquiry.sourcePage],
    ['Message', enquiry.message || '-'],
  ];
  try {
    const result = await sendEmail({
      to: ADMIN_EMAIL,
      replyTo: enquiry.email,
      subject: `New enquiry from ${enquiry.fullName}${enquiry.propertyTitle ? ` (${enquiry.propertyTitle})` : ''}`,
      text: rows.map(([label, value]) => `${label}: ${value}`).join('\n'),
      html: `<h3>New website enquiry</h3>${rows
        .map(([label, value]) => `<p style="white-space:pre-line"><b>${label}:</b> ${escapeHtml(value)}</p>`)
        .join('')}`,
      dbSmtpConfig,
    });
    if (!result.sent) console.warn('[Enquiry Mail]', result.reason);
  } catch (error) {
    console.error('[Enquiry Mail Error]', error.message);
  }
};

module.exports = { notifyNewEnquiry, escapeHtml };
