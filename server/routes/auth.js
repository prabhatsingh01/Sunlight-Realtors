const express = require('express');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const { protectAdmin, getJwtSecret } = require('../middleware/auth');
const { readStore, writeStore } = require('../config/localFallback');
const { getDbStatus, connectDB, isDbReady } = require('../config/db');
const { ensureDatabaseSeeded } = require('../config/seed');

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

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const normalizedEmail = String(email).toLowerCase().trim();

    if (isDbReady()) {
      const user = await User.findByEmail(normalizedEmail, true);
      if (!user || !(await User.comparePassword(password, user.password))) {
        return res.status(401).json({ message: 'Invalid email or password' });
      }
      const updatedUser = await User.updateLastLogin(user.id);
      const token = signToken(updatedUser || user);

      return res.json({
        token,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          lastLoginAt: updatedUser?.lastLoginAt || new Date().toISOString(),
        },
      });
    }

    const store = readStore();
    const user = store.users.find((u) => u.email === normalizedEmail);
    if (!user || !bcrypt.compareSync(password, user.passwordHash)) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }
    user.lastLoginAt = new Date().toISOString();
    writeStore(store);

    const token = signToken(user);
    return res.json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        lastLoginAt: user.lastLoginAt,
      },
    });
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Authentication failed' });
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
