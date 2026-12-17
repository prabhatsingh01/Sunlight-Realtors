const jwt = require('jsonwebtoken');

const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret === 'change_this_to_a_strong_random_secret_key') {
    return 'sunlight_realtors_dev_fallback_secret_change_in_prod';
  }
  return secret;
};

const extractBearerToken = (req) => {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  return token || null;
};

const protectAdmin = (req, res, next) => {
  const token = extractBearerToken(req);

  if (!token) {
    return res.status(401).json({ message: 'Unauthorized: Missing authentication token' });
  }

  try {
    const decoded = jwt.verify(token, getJwtSecret(), {
      algorithms: ['HS256'],
    });
    if (!decoded || !decoded.id || !['admin', 'editor'].includes(decoded.role)) {
      return res.status(403).json({ message: 'Forbidden: Admin access required' });
    }
    req.user = decoded;
    return next();
  } catch (error) {
    const msg =
      error.name === 'TokenExpiredError'
        ? 'Unauthorized: Session expired, please sign in again'
        : 'Unauthorized: Invalid authentication token';
    return res.status(401).json({ message: msg });
  }
};

module.exports = { protectAdmin, getJwtSecret, extractBearerToken };
