const jwt = require('jsonwebtoken');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');

const protect = asyncHandler(async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    res.status(401);
    throw new Error('Not authorized. Please sign in to continue.');
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('-password');

    if (!user) {
      res.status(401);
      throw new Error('Account no longer exists.');
    }
    if (!user.isActive) {
      res.status(403);
      throw new Error('Your account has been deactivated. Contact an administrator.');
    }

    req.user = user;
    next();
  } catch (err) {
    res.status(401);
    throw new Error(err.name === 'TokenExpiredError' ? 'Session expired. Please sign in again.' : 'Invalid authentication token.');
  }
});

const authorize = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    res.status(403);
    throw new Error('Access denied. You do not have permission for this action.');
  }
  next();
};

const requirePermission = (permission) => (req, res, next) => {
  if (!req.user) {
    res.status(401);
    throw new Error('Not authorized.');
  }
  if (req.user.role === 'admin' || req.user.hasPermission(permission)) {
    return next();
  }
  res.status(403);
  throw new Error(`Access denied. Missing required permission: ${permission}`);
};

module.exports = { protect, authorize, requirePermission };

