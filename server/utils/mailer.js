const nodemailer = require('nodemailer');

const resolveSmtpSettings = (dbSmtpConfig = {}) => {
  const host = dbSmtpConfig.host || process.env.SMTP_HOST || '';
  // the saved port belongs to the saved host; without one the environment settings apply
  const port = Number((dbSmtpConfig.host && dbSmtpConfig.port) || process.env.SMTP_PORT || 587);
  const secure =
    typeof dbSmtpConfig.secure === 'boolean' && dbSmtpConfig.host
      ? dbSmtpConfig.secure
      : String(process.env.SMTP_SECURE || 'false').toLowerCase() === 'true';
  const user = dbSmtpConfig.user || process.env.SMTP_USER || '';
  const pass = dbSmtpConfig.pass || process.env.SMTP_PASS || '';
  const fromName = dbSmtpConfig.fromName || process.env.SMTP_FROM_NAME || 'Sunlight Realtors';
  const fromEmail =
    dbSmtpConfig.fromEmail || process.env.SMTP_FROM_EMAIL || user || 'sunlightrealtors@gmail.com';

  const isConfigured =
    Boolean(host && user && pass) &&
    !user.includes('your-smtp-email') &&
    !pass.includes('your-smtp-app-password');

  return { host, port, secure, user, pass, fromName, fromEmail, isConfigured };
};

const sendEmail = async ({ to, replyTo, subject, html, text, attachments, dbSmtpConfig }) => {
  const cfg = resolveSmtpSettings(dbSmtpConfig);

  if (!cfg.isConfigured) {
    return {
      sent: false,
      deliveryMode: 'simulated',
      reason: 'SMTP credentials not configured yet (set SMTP_HOST, SMTP_USER, SMTP_PASS in server/.env or Admin > Settings)',
      messageId: `local-${Date.now()}`,
    };
  }

  const transporter = nodemailer.createTransport({
    host: cfg.host,
    port: cfg.port,
    secure: cfg.secure,
    // fail quickly instead of leaving a website visitor waiting
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: attachments?.length ? 60000 : 10000,
    auth: {
      user: cfg.user,
      pass: cfg.pass,
    },
  });

  const info = await transporter.sendMail({
    from: `"${cfg.fromName}" <${cfg.fromEmail}>`,
    to,
    replyTo,
    subject,
    text,
    html,
    attachments,
  });

  return {
    sent: true,
    deliveryMode: 'smtp',
    messageId: info.messageId,
  };
};

module.exports = { resolveSmtpSettings, sendEmail, sendEnquiryReplyEmail: sendEmail };
