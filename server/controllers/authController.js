const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const generateToken = require('../utils/generateToken');

// @desc    Register a new user account (first user becomes admin, subsequent users become staff)
// @route   POST /api/auth/register
// @access  Public
const register = asyncHandler(async (req, res) => {
  const { name, email, password, phone = '' } = req.body;
  const normalizedEmail = email.toLowerCase().trim();

  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    res.status(409);
    throw new Error('An account with this email already exists.');
  }

  const userCount = await User.countDocuments();
  const isFirstUser = userCount === 0;
  const role = isFirstUser ? 'admin' : 'staff';

  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    password,
    phone: typeof phone === 'string' ? phone.trim() : '',
    role,
    permissions: isFirstUser
      ? {
          canManageProducts: true,
          canManageCategories: true,
          canManageStock: true,
          canManageSales: true,
          canManageSuppliers: true,
          canViewReports: true,
        }
      : {
          canManageProducts: true,
          canManageCategories: false,
          canManageStock: true,
          canManageSales: true,
          canManageSuppliers: false,
          canViewReports: true,
        },
    lastLogin: new Date(),
  });

  const token = generateToken(user._id);

  res.status(201).json({
    success: true,
    message: isFirstUser
      ? 'Admin account created successfully.'
      : 'Account registered successfully.',
    token,
    user: {
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      phone: user.phone,
      permissions: user.permissions,
      lastLogin: user.lastLogin,
      createdAt: user.createdAt,
    },
  });
});

// @desc    Authenticate user & get token
// @route   POST /api/auth/login
// @access  Public
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
  if (!user) {
    res.status(401);
    throw new Error('Invalid email or password.');
  }

  if (!user.isActive) {
    res.status(403);
    throw new Error('This account has been deactivated. Contact an administrator.');
  }

  const isMatch = await user.matchPassword(password);
  if (!isMatch) {
    res.status(401);
    throw new Error('Invalid email or password.');
  }

  user.lastLogin = new Date();
  await user.save({ validateBeforeSave: false });

  const token = generateToken(user._id);

  res.json({
    success: true,
    token,
    user: {
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      phone: user.phone,
      permissions: user.permissions,
      lastLogin: user.lastLogin,
      createdAt: user.createdAt,
    },
  });
});

// @desc    Get current logged-in user
// @route   GET /api/auth/me
// @access  Private
const getMe = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    user: req.user,
  });
});

// @desc    Update own profile (name, phone, optional password change)
// @route   PUT /api/auth/profile
// @access  Private
const updateProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('+password');
  if (!user) {
    res.status(404);
    throw new Error('User not found.');
  }

  if (req.body.name) user.name = req.body.name.trim();
  if (typeof req.body.phone === 'string') user.phone = req.body.phone.trim();

  if (req.body.newPassword) {
    if (!req.body.currentPassword) {
      res.status(400);
      throw new Error('Current password is required to set a new password.');
    }
    const match = await user.matchPassword(req.body.currentPassword);
    if (!match) {
      res.status(400);
      throw new Error('Current password is incorrect.');
    }
    if (req.body.newPassword.length < 6) {
      res.status(400);
      throw new Error('New password must be at least 6 characters.');
    }
    user.password = req.body.newPassword;
  }

  await user.save();

  res.json({
    success: true,
    message: 'Profile updated successfully.',
    user: {
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      phone: user.phone,
      permissions: user.permissions,
      lastLogin: user.lastLogin,
    },
  });
});

// @desc    Logout user (stateless JWT client discard)
// @route   POST /api/auth/logout
// @access  Private
const logout = asyncHandler(async (_req, res) => {
  res.json({
    success: true,
    message: 'Signed out successfully.',
  });
});

module.exports = { register, login, getMe, updateProfile, logout };

