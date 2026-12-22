const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');

// @desc    List all users
// @route   GET /api/users
// @access  Private/Admin
const getUsers = asyncHandler(async (_req, res) => {
  const users = await User.find().select('-password').sort({ createdAt: -1 });
  res.json({ success: true, count: users.length, data: users });
});

// @desc    Create a new staff/admin user
// @route   POST /api/users
// @access  Private/Admin
const createUser = asyncHandler(async (req, res) => {
  const { name, email, password, role = 'staff', phone = '', permissions } = req.body;

  const normalizedEmail = email.toLowerCase().trim();
  const exists = await User.findOne({ email: normalizedEmail });
  if (exists) {
    res.status(409);
    throw new Error('A user with this email already exists.');
  }

  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    password,
    role,
    phone: phone.trim(),
    permissions:
      role === 'admin'
        ? {
            canManageProducts: true,
            canManageCategories: true,
            canManageStock: true,
            canManageSales: true,
            canManageSuppliers: true,
            canViewReports: true,
          }
        : permissions || undefined,
  });

  res.status(201).json({
    success: true,
    message: `User "${user.name}" created.`,
    data: {
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      phone: user.phone,
      isActive: user.isActive,
      permissions: user.permissions,
      createdAt: user.createdAt,
    },
  });
});

// @desc    Update user role, permissions, or active status
// @route   PUT /api/users/:id
// @access  Private/Admin
const updateUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id).select('+password');
  if (!user) {
    res.status(404);
    throw new Error('User not found.');
  }

  const { name, phone, role, isActive, permissions, password } = req.body;

  // Prevent admin from accidentally locking themselves out
  if (String(user._id) === String(req.user._id)) {
    if (isActive === false) {
      res.status(400);
      throw new Error('You cannot deactivate your own account.');
    }
    if (role && role !== 'admin') {
      res.status(400);
      throw new Error('You cannot remove your own admin privileges.');
    }
  }

  if (typeof name === 'string') user.name = name.trim();
  if (typeof phone === 'string') user.phone = phone.trim();
  if (role === 'admin' || role === 'staff') user.role = role;
  if (typeof isActive === 'boolean') user.isActive = isActive;
  if (permissions && typeof permissions === 'object') {
    user.permissions = { ...user.permissions.toObject(), ...permissions };
  }
  if (password && password.length >= 6) {
    user.password = password;
  }

  await user.save();

  res.json({
    success: true,
    message: 'User updated successfully.',
    data: {
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      phone: user.phone,
      isActive: user.isActive,
      permissions: user.permissions,
      lastLogin: user.lastLogin,
    },
  });
});

// @desc    Delete user
// @route   DELETE /api/users/:id
// @access  Private/Admin
const deleteUser = asyncHandler(async (req, res) => {
  if (String(req.params.id) === String(req.user._id)) {
    res.status(400);
    throw new Error('You cannot delete your own account.');
  }

  const user = await User.findById(req.params.id);
  if (!user) {
    res.status(404);
    throw new Error('User not found.');
  }

  await user.deleteOne();
  res.json({ success: true, message: `User "${user.name}" deleted.` });
});

module.exports = { getUsers, createUser, updateUser, deleteUser };

