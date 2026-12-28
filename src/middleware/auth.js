const jwt = require('jsonwebtoken');
const { jwt: config } = require('../config/env');
const HttpError = require('../utils/httpError');

const authenticate = (req, res, next) => {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme.toLowerCase() !== 'bearer' || !token) {
    throw new HttpError(401, 'Authentication token is required');
  }

  try {
    const payload = jwt.verify(token, config.secret, { algorithms: ['HS256'] });
    req.user = { id: Number(payload.sub), role: payload.role };
  } catch {
    throw new HttpError(401, 'Invalid or expired token');
  }

  next();
};

const requireRole = (role) => (req, res, next) => {
  if (req.user.role !== role) {
    throw new HttpError(403, `Only a ${role.toLowerCase()} can perform this action`);
  }
  next();
};

module.exports = { authenticate, requireRole };
