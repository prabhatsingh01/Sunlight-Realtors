const express = require('express');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const { protectAdmin, getJwtSecret } = require('../middleware/auth');
const { readStore, writeStore } = require('../config/localFallback');
const { getDbStatus, connectDB, isDbReady } = require('../config/db');
const { ensureDatabaseSeeded } = require('../config/seed');
const { ADMIN_EMAIL } = require('../config/adminAccount');
const { issueCode, removeCode, useOtp, useResetToken } = require('../config/authStore');
const SiteContent = require('../models/SiteContent');
const { sendEmail } = require('../utils/mailer');

const router = express.Router();

const signToken = (user) => {
  return jwt.sign(
    {
      id: user._id || user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    },
    getJwtSecret(),
    {
      algorithm: 'HS256',
      expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    }
  );
};

const OTP_MINUTES = 10;
const RESET_MINUTES = 30;

const sha256 = (value) => crypto.createHash('sha256').update(value).digest('hex');
const otpHash = (userId, otp) => crypto.createHmac('sha256', getJwtSecret()).update(`${userId}:${otp}`).digest('hex');

const findUserByEmail = async (email) => {
  if (isDbReady()) return User.findByEmail(email, true);
  const user = readStore().users.find((u) => u.email === email);
  return user ? { ...user, id: user._id, password: user.passwordHash } : null;
};

const findUserById = async (id) => {
  if (isDbReady()) return User.findById(id);
  const user = readStore().users.find((u) => u._id === id);
  return user ? { ...user, id: user._id } : null;
};

const sendAdminEmail = async (subject, text, html) => {
  const content = isDbReady() ? await SiteContent.getMain() : readStore().siteContent;
  const result = await sendEmail({ to: ADMIN_EMAIL, subject, text, html, dbSmtpConfig: content?.smtpConfig || {} }).catch((error) => {
    throw Object.assign(error, { isMailError: true });
  });
  if (!result.sent) throw Object.assign(new Error('SMTP settings are missing'), { isMailError: true });
};

// Emails a fresh code unless one was sent in the last minute.
const sendOtp = async (userId) => {
  const otp = String(crypto.randomInt(0, 1000000)).padStart(6, '0');
  if (!(await issueCode(userId, 'otp', otpHash(userId, otp), OTP_MINUTES))) return false;
  try {
    await sendAdminEmail(
      `${otp} is your Sunlight Realtors admin login code`,
      `Your admin login code is ${otp}. It expires in ${OTP_MINUTES} minutes.\nIf you did not try to sign in, change your password.`,
      `<p>Your admin login code is</p><p style="font-size:28px;font-weight:bold;letter-spacing:6px">${otp}</p><p>It expires in ${OTP_MINUTES} minutes. If you did not try to sign in, change your password.</p>`
    );
  } catch (error) {
    await removeCode(userId, 'otp');
    throw error;
  }
  return true;
};

// Proves the password step was passed. It carries no role, so it is not a session token.
const signChallenge = (userId) =>
  jwt.sign({ id: userId, purpose: 'otp' }, getJwtSecret(), { algorithm: 'HS256', expiresIn: `${OTP_MINUTES}m` });

const readChallenge = (challenge) => {
  try {
    const decoded = jwt.verify(String(challenge || ''), getJwtSecret(), { algorithms: ['HS256'] });
    return decoded.purpose === 'otp' ? decoded.id : null;
  } catch {
    return null;
  }
};

const mailFailure = (res, error) => {
  if (!error.isMailError) {
    console.error('[Auth Error]', error.message);
    return res.status(500).json({ message: 'Sign-in service error. Please check the server logs.' });
  }
  console.error('[Auth Mail Error]', error.message);
  return res.status(502).json({ message: 'Could not send the email. Please check the server SMTP settings.' });
};

// Reset links are built from server settings only, never from the request's Host header.
const siteUrl = () => {
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  const url = process.env.SITE_URL || (vercel ? `https://${vercel}` : process.env.CLIENT_URL) || 'http://localhost:5173';
  return url.replace(/\/+$/, '');
};

// POST /api/auth/login — step 1: check the password, then email a one-time code
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const user = await findUserByEmail(String(email).toLowerCase().trim());
    if (!user || !(await User.comparePassword(String(password), user.password))) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    try {
      await sendOtp(user.id);
    } catch (error) {
      return mailFailure(res, error);
    }
    return res.json({ otpRequired: true, challenge: signChallenge(user.id), sentTo: ADMIN_EMAIL });
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Authentication failed' });
  }
});

// POST /api/auth/verify-otp — step 2: exchange the code for a session
router.post('/verify-otp', async (req, res) => {
  try {
    const userId = readChallenge(req.body.challenge);
    if (!userId) {
      return res.status(401).json({ message: 'Sign-in timed out. Please enter your password again.' });
    }
    const otp = String(req.body.otp || '').trim();
    if (!(await useOtp(userId, otpHash(userId, otp)))) {
      return res.status(401).json({ message: 'Wrong or expired code. After 5 wrong tries, request a new one.' });
    }

    const found = await findUserById(userId);
    if (!found) return res.status(401).json({ message: 'Account no longer exists' });

    let lastLoginAt = new Date().toISOString();
    if (isDbReady()) {
      lastLoginAt = (await User.updateLastLogin(userId))?.lastLoginAt || lastLoginAt;
    } else {
      const store = readStore();
      store.users.find((u) => u._id === userId).lastLoginAt = lastLoginAt;
      writeStore(store);
    }

    return res.json({
      token: signToken(found),
      user: { id: userId, name: found.name, email: found.email, role: found.role, lastLoginAt },
    });
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Verification failed' });
  }
});

// POST /api/auth/resend-otp
router.post('/resend-otp', async (req, res) => {
  try {
    const userId = readChallenge(req.body.challenge);
    if (!userId) {
      return res.status(401).json({ message: 'Sign-in timed out. Please enter your password again.' });
    }
    let sent;
    try {
      sent = await sendOtp(userId);
    } catch (error) {
      return mailFailure(res, error);
    }
    if (!sent) return res.status(429).json({ message: 'Please wait a minute before asking for another code.' });
    return res.json({ challenge: signChallenge(userId), message: `A new code was sent to ${ADMIN_EMAIL}` });
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Could not resend the code' });
  }
});

// POST /api/auth/forgot-password
router.post('/forgot-password', async (req, res) => {
  try {
    const email = String(req.body.email || '').toLowerCase().trim();
    const message = 'If that is the admin email, a reset link is on its way. Check the inbox and spam folder.';
    const user = email === ADMIN_EMAIL ? await findUserByEmail(email) : null;
    if (!user) return res.json({ message });

    const token = crypto.randomBytes(32).toString('hex');
    if (await issueCode(user.id, 'reset', sha256(token), RESET_MINUTES)) {
      // The token sits after "#" so it never reaches server logs.
      const link = `${siteUrl()}/admin/reset-password#token=${token}`;
      try {
        await sendAdminEmail(
          'Reset your Sunlight Realtors admin password',
          `Reset your admin password using this link (valid for ${RESET_MINUTES} minutes):\n${link}\n\nIf you did not ask for this, ignore this email.`,
          `<p>Use the link below to reset your admin password. It is valid for ${RESET_MINUTES} minutes and works once.</p><p><a href="${link}">Reset password</a></p><p>If you did not ask for this, ignore this email.</p>`
        );
      } catch (error) {
        await removeCode(user.id, 'reset');
        return mailFailure(res, error);
      }
    }
    return res.json({ message });
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Could not send the reset link' });
  }
});

// POST /api/auth/reset-password
router.post('/reset-password', async (req, res) => {
  try {
    const token = String(req.body.token || '');
    const password = String(req.body.password || '');
    if (password.length < 8) {
      return res.status(400).json({ message: 'Use a password of at least 8 characters' });
    }
    const userId = token ? await useResetToken(sha256(token)) : null;
    if (!userId) {
      return res.status(400).json({ message: 'This reset link is invalid or has expired. Request a new one.' });
    }

    if (isDbReady()) {
      await User.updatePassword(userId, password);
    } else {
      const store = readStore();
      store.users.find((u) => u._id === userId).passwordHash = bcrypt.hashSync(password, 12);
      writeStore(store);
    }
    // Any half-finished sign-in that used the old password is cancelled.
    await removeCode(userId, 'otp');
    return res.json({ message: 'Password changed. You can now sign in with the new password.' });
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Could not reset the password' });
  }
});

// GET /api/auth/me
router.get('/me', protectAdmin, async (req, res) => {
  try {
    let currentUser = req.user;
    if (isDbReady()) {
      const dbUser = await User.findById(req.user.id);
      if (!dbUser) {
        return res.status(401).json({ message: 'Unauthorized: Account no longer exists' });
      }
      currentUser = {
        id: dbUser.id,
        name: dbUser.name,
        email: dbUser.email,
        role: dbUser.role,
        lastLoginAt: dbUser.lastLoginAt,
      };
    }

    return res.json({
      user: currentUser,
      db: getDbStatus(),
    });
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Failed to verify session' });
  }
});

// POST /api/auth/change-password
router.post('/change-password', protectAdmin, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword || String(newPassword).length < 6) {
      return res.status(400).json({
        message: 'Current password and a new password (at least 6 characters) are required',
      });
    }

    if (isDbReady()) {
      const user = await User.findById(req.user.id, true);
      if (!user || !(await User.comparePassword(currentPassword, user.password))) {
        return res.status(401).json({ message: 'Current password is incorrect' });
      }
      await User.updatePassword(user.id, newPassword);
      return res.json({ message: 'Password updated successfully' });
    }

    const store = readStore();
    const user = store.users.find((u) => u._id === req.user.id || u.email === req.user.email);
    if (!user || !bcrypt.compareSync(currentPassword, user.passwordHash)) {
      return res.status(401).json({ message: 'Current password is incorrect' });
    }
    user.passwordHash = bcrypt.hashSync(newPassword, 12);
    writeStore(store);
    return res.json({ message: 'Password updated successfully' });
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Failed to update password' });
  }
});

// POST /api/auth/logout
router.post('/logout', protectAdmin, (req, res) => {
  return res.json({ message: 'Logged out successfully' });
});

// GET /api/auth/db-status
router.get('/db-status', protectAdmin, (req, res) => {
  return res.json(getDbStatus());
});

// POST /api/auth/reconnect-db
router.post('/reconnect-db', protectAdmin, async (req, res) => {
  const result = await connectDB();
  if (result.connected) {
    await ensureDatabaseSeeded();
  }
  return res.json({ ...result, status: getDbStatus() });
});

module.exports = router;
