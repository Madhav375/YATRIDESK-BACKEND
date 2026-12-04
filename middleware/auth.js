const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

async function userFromRequest(req) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;

  try {
    const payload = jwt.verify(header.slice(7), env.jwtSecret);
    const user = await User.findById(payload.id);
    // A password change raises tokenVersion, which signs out older sessions.
    if (!user || user.tokenVersion !== payload.version) return null;
    return user;
  } catch {
    return null;
  }
}

const protect = asyncHandler(async (req, res, next) => {
  const user = await userFromRequest(req);
  if (!user) throw new ApiError(401, 'Please log in to continue');
  if (!user.isActive) throw new ApiError(403, 'This account has been deactivated');
  req.user = user;
  next();
});

// For public routes that show a little more to a signed-in owner or admin.
const optionalAuth = asyncHandler(async (req, res, next) => {
  const user = await userFromRequest(req);
  if (user && user.isActive) req.user = user;
  next();
});

const authorize =
  (...roles) =>
  (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return next(new ApiError(403, 'You do not have permission to do this'));
    }
    return next();
  };

module.exports = { protect, optionalAuth, authorize };
