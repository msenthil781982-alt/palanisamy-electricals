const Category = require('../models/Category');
const Product = require('../models/Product');
const asyncHandler = require('../utils/asyncHandler');

// @desc    Get all categories with active product counts
// @route   GET /api/categories
// @access  Private
const getCategories = asyncHandler(async (req, res) => {
  const { search } = req.query;
  const filter = {};
  if (search && search.trim()) {
    filter.name = { $regex: search.trim(), $options: 'i' };
  }

  const [categories, productCounts] = await Promise.all([
    Category.find(filter).sort({ name: 1 }),
    Product.aggregate([
      { $match: { isDeleted: false } },
      {
        $group: {
          _id: '$category',
          productCount: { $sum: 1 },
          totalStock: { $sum: '$quantity' },
          totalValue: { $sum: { $multiply: ['$quantity', '$purchasePrice'] } },
        },
      },
    ]),
  ]);

  const countMap = new Map(productCounts.map((c) => [String(c._id), c]));

  const data = categories.map((cat) => {
    const stats = countMap.get(String(cat._id)) || {
      productCount: 0,
      totalStock: 0,
      totalValue: 0,
    };
    return {
      ...cat.toObject(),
      productCount: stats.productCount,
      totalStock: stats.totalStock,
      totalValue: Math.round(stats.totalValue * 100) / 100,
    };
  });

  res.json({ success: true, count: data.length, data });
});

// @desc    Create a new category
// @route   POST /api/categories
// @access  Private (Admin or canManageCategories)
const createCategory = asyncHandler(async (req, res) => {
  const { name, description, icon, color } = req.body;
  const normalized = name.trim();

  const existing = await Category.findOne({
    name: { $regex: `^${normalized.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, $options: 'i' },
  });
  if (existing) {
    res.status(409);
    throw new Error(`Category "${normalized}" already exists.`);
  }

  const category = await Category.create({
    name: normalized,
    description: description?.trim() || '',
    icon: icon?.trim() || 'Zap',
    color: color?.trim() || '#06b6d4',
  });

  res.status(201).json({
    success: true,
    message: 'Category created successfully.',
    data: category,
  });
});

// @desc    Update a category
// @route   PUT /api/categories/:id
// @access  Private (Admin or canManageCategories)
const updateCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) {
    res.status(404);
    throw new Error('Category not found.');
  }

  const { name, description, icon, color, isActive } = req.body;
  if (name && name.trim() !== category.name) {
    const duplicate = await Category.findOne({
      _id: { $ne: category._id },
      name: { $regex: `^${name.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, $options: 'i' },
    });
    if (duplicate) {
      res.status(409);
      throw new Error(`Category "${name.trim()}" already exists.`);
    }
    category.name = name.trim();
  }

  if (typeof description === 'string') category.description = description.trim();
  if (typeof icon === 'string' && icon.trim()) category.icon = icon.trim();
  if (typeof color === 'string' && color.trim()) category.color = color.trim();
  if (typeof isActive === 'boolean') category.isActive = isActive;

  await category.save();

  res.json({
    success: true,
    message: 'Category updated successfully.',
    data: category,
  });
});

// @desc    Delete a category (blocked if active products reference it)
// @route   DELETE /api/categories/:id
// @access  Private (Admin or canManageCategories)
const deleteCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) {
    res.status(404);
    throw new Error('Category not found.');
  }

  const linkedCount = await Product.countDocuments({
    category: category._id,
    isDeleted: false,
  });
  if (linkedCount > 0) {
    res.status(400);
    throw new Error(
      `Cannot delete "${category.name}" because ${linkedCount} active product(s) belong to it. Reassign them first.`
    );
  }

  await category.deleteOne();

  res.json({
    success: true,
    message: `Category "${category.name}" deleted.`,
  });
});

module.exports = { getCategories, createCategory, updateCategory, deleteCategory };

