const Product = require('../models/Product');
const Category = require('../models/Category');
const StockMovement = require('../models/StockMovement');
const Supplier = require('../models/Supplier');
const asyncHandler = require('../utils/asyncHandler');
const { removeUploadedFile } = require('../middleware/upload');

// @desc    Get products with search, filter, sort, pagination
// @route   GET /api/products
// @access  Private
const getProducts = asyncHandler(async (req, res) => {
  const {
    search,
    category,
    brand,
    stockStatus,
    sortBy = 'createdAt',
    order = 'desc',
    page = 1,
    limit = 50,
  } = req.query;

  const filter = { isDeleted: false };

  if (search && search.trim()) {
    const q = search.trim();
    filter.$or = [
      { name: { $regex: q, $options: 'i' } },
      { sku: { $regex: q, $options: 'i' } },
      { brand: { $regex: q, $options: 'i' } },
      { modelNumber: { $regex: q, $options: 'i' } },
    ];
  }

  if (category && category !== 'all') {
    filter.category = category;
  }

  if (brand && brand !== 'all') {
    filter.brand = { $regex: `^${brand.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, $options: 'i' };
  }

  if (stockStatus === 'out_of_stock') {
    filter.quantity = { $lte: 0 };
  } else if (stockStatus === 'low_stock') {
    filter.$expr = {
      $and: [{ $gt: ['$quantity', 0] }, { $lte: ['$quantity', '$minStockLevel'] }],
    };
  } else if (stockStatus === 'in_stock') {
    filter.$expr = { $gt: ['$quantity', '$minStockLevel'] };
  }

  const allowedSorts = {
    name: 'name',
    price: 'sellingPrice',
    sellingPrice: 'sellingPrice',
    purchasePrice: 'purchasePrice',
    quantity: 'quantity',
    sku: 'sku',
    createdAt: 'createdAt',
  };
  const sortField = allowedSorts[sortBy] || 'createdAt';
  const sortDir = order === 'asc' ? 1 : -1;

  const pageNum = Math.max(Number(page) || 1, 1);
  const limitNum = Math.min(Math.max(Number(limit) || 50, 1), 200);
  const skip = (pageNum - 1) * limitNum;

  const [products, total, brands] = await Promise.all([
    Product.find(filter)
      .populate('category', 'name color icon')
      .populate('supplier', 'name companyName phone')
      .sort({ [sortField]: sortDir })
      .skip(skip)
      .limit(limitNum),
    Product.countDocuments(filter),
    Product.distinct('brand', { isDeleted: false }),
  ]);

  res.json({
    success: true,
    data: products,
    meta: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum) || 1,
      brands: brands.filter(Boolean).sort((a, b) => a.localeCompare(b)),
    },
  });
});

// @desc    Get single product details + recent stock movements
// @route   GET /api/products/:id
// @access  Private
const getProductById = asyncHandler(async (req, res) => {
  const product = await Product.findOne({ _id: req.params.id, isDeleted: false })
    .populate('category', 'name color icon')
    .populate('supplier', 'name companyName phone email')
    .populate('createdBy', 'name');

  if (!product) {
    res.status(404);
    throw new Error('Product not found.');
  }

  const movements = await StockMovement.find({ product: product._id })
    .sort({ movementDate: -1 })
    .limit(15)
    .populate('performedBy', 'name');

  res.json({
    success: true,
    data: {
      ...product.toJSON(),
      movements,
    },
  });
});

// @desc    Create a new product
// @route   POST /api/products
// @access  Private (Admin or canManageProducts)
const createProduct = asyncHandler(async (req, res) => {
  const {
    sku,
    name,
    category,
    brand,
    modelNumber,
    description,
    purchasePrice,
    sellingPrice,
    quantity = 0,
    minStockLevel = 5,
    unit = 'piece',
    supplier,
  } = req.body;

  const normalizedSku = String(sku).trim().toUpperCase();

  // Prevent duplicate SKU (even against soft-deleted products so historical references stay unambiguous)
  const existingSku = await Product.findOne({ sku: normalizedSku });
  if (existingSku) {
    if (req.file) removeUploadedFile(`/uploads/${req.file.filename}`);
    res.status(409);
    throw new Error(
      existingSku.isDeleted
        ? `SKU "${normalizedSku}" belongs to an archived product. Please use a unique SKU.`
        : `A product with SKU "${normalizedSku}" already exists.`
    );
  }

  const catExists = await Category.findById(category);
  if (!catExists) {
    if (req.file) removeUploadedFile(`/uploads/${req.file.filename}`);
    res.status(400);
    throw new Error('Selected category does not exist.');
  }

  const qtyNum = Number(quantity);
  if (Number.isNaN(qtyNum) || qtyNum < 0) {
    if (req.file) removeUploadedFile(`/uploads/${req.file.filename}`);
    res.status(400);
    throw new Error('Quantity cannot be negative.');
  }

  const imagePath = req.file ? `/uploads/${req.file.filename}` : '';

  const product = await Product.create({
    sku: normalizedSku,
    name: name.trim(),
    category,
    brand: brand.trim(),
    modelNumber: modelNumber?.trim() || '',
    description: description?.trim() || '',
    purchasePrice: Number(purchasePrice),
    sellingPrice: Number(sellingPrice),
    quantity: qtyNum,
    minStockLevel: Number(minStockLevel),
    unit,
    image: imagePath,
    supplier: supplier || null,
    createdBy: req.user._id,
  });

  if (supplier) {
    await Supplier.findByIdAndUpdate(supplier, { $addToSet: { productsSupplied: product._id } });
  }

  if (qtyNum > 0) {
    await StockMovement.create({
      product: product._id,
      productSnapshot: { sku: product.sku, name: product.name, unit: product.unit },
      previousQuantity: 0,
      addedQuantity: qtyNum,
      removedQuantity: 0,
      newQuantity: qtyNum,
      movementType: 'initial',
      referenceType: 'product',
      referenceId: product.sku,
      notes: 'Initial stock on product creation',
      performedBy: req.user._id,
    });
  }

  const populated = await Product.findById(product._id)
    .populate('category', 'name color icon')
    .populate('supplier', 'name companyName');

  res.status(201).json({
    success: true,
    message: 'Product added successfully.',
    data: populated,
  });
});

// @desc    Update an existing product
// @route   PUT /api/products/:id
// @access  Private (Admin or canManageProducts)
const updateProduct = asyncHandler(async (req, res) => {
  const product = await Product.findOne({ _id: req.params.id, isDeleted: false });
  if (!product) {
    if (req.file) removeUploadedFile(`/uploads/${req.file.filename}`);
    res.status(404);
    throw new Error('Product not found.');
  }

  const {
    sku,
    name,
    category,
    brand,
    modelNumber,
    description,
    purchasePrice,
    sellingPrice,
    minStockLevel,
    unit,
    supplier,
    removeImage,
  } = req.body;

  if (sku && String(sku).trim().toUpperCase() !== product.sku) {
    const normalizedSku = String(sku).trim().toUpperCase();
    const duplicate = await Product.findOne({ sku: normalizedSku, _id: { $ne: product._id } });
    if (duplicate) {
      if (req.file) removeUploadedFile(`/uploads/${req.file.filename}`);
      res.status(409);
      throw new Error(`SKU "${normalizedSku}" is already in use.`);
    }
    product.sku = normalizedSku;
  }

  if (category) {
    const catExists = await Category.findById(category);
    if (!catExists) {
      if (req.file) removeUploadedFile(`/uploads/${req.file.filename}`);
      res.status(400);
      throw new Error('Selected category does not exist.');
    }
    product.category = category;
  }

  if (typeof name === 'string') product.name = name.trim();
  if (typeof brand === 'string') product.brand = brand.trim();
  if (typeof modelNumber === 'string') product.modelNumber = modelNumber.trim();
  if (typeof description === 'string') product.description = description.trim();
  if (purchasePrice !== undefined) product.purchasePrice = Number(purchasePrice);
  if (sellingPrice !== undefined) product.sellingPrice = Number(sellingPrice);
  if (minStockLevel !== undefined) product.minStockLevel = Number(minStockLevel);
  if (unit) product.unit = unit;

  const prevSupplier = product.supplier ? String(product.supplier) : null;
  if (supplier !== undefined) {
    product.supplier = supplier || null;
    if (prevSupplier && prevSupplier !== String(supplier || '')) {
      await Supplier.findByIdAndUpdate(prevSupplier, { $pull: { productsSupplied: product._id } });
    }
    if (supplier) {
      await Supplier.findByIdAndUpdate(supplier, { $addToSet: { productsSupplied: product._id } });
    }
  }

  if (req.file) {
    if (product.image) removeUploadedFile(product.image);
    product.image = `/uploads/${req.file.filename}`;
  } else if (removeImage === 'true' || removeImage === true) {
    if (product.image) removeUploadedFile(product.image);
    product.image = '';
  }

  await product.save();

  const populated = await Product.findById(product._id)
    .populate('category', 'name color icon')
    .populate('supplier', 'name companyName');

  res.json({
    success: true,
    message: 'Product updated successfully.',
    data: populated,
  });
});

// @desc    Soft-delete a product so historical sales & stock records stay intact
// @route   DELETE /api/products/:id
// @access  Private (Admin or canManageProducts)
const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findOne({ _id: req.params.id, isDeleted: false });
  if (!product) {
    res.status(404);
    throw new Error('Product not found.');
  }

  product.isDeleted = true;
  product.deletedAt = new Date();
  await product.save();

  if (product.supplier) {
    await Supplier.findByIdAndUpdate(product.supplier, { $pull: { productsSupplied: product._id } });
  }

  res.json({
    success: true,
    message: `"${product.name}" removed from active inventory. Historical sales records are preserved.`,
  });
});

module.exports = {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
};

