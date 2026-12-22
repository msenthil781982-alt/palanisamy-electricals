const Product = require('../models/Product');
const StockMovement = require('../models/StockMovement');
const asyncHandler = require('../utils/asyncHandler');
const { runWithTransaction } = require('../utils/transaction');

// @desc    Record Stock In (add purchased/received stock)
// @route   POST /api/stock/in
// @access  Private (Admin or canManageStock)
const stockIn = asyncHandler(async (req, res) => {
  const { productId, quantity, notes = '', referenceId = '' } = req.body;
  const qty = Number(quantity);

  if (Number.isNaN(qty) || qty <= 0) {
    res.status(400);
    throw new Error('Quantity to add must be greater than zero.');
  }

  const result = await runWithTransaction(async (session) => {
    const product = await Product.findOne({ _id: productId, isDeleted: false }).session(session);
    if (!product) {
      res.status(404);
      throw new Error('Product not found.');
    }

    const updated = await Product.findOneAndUpdate(
      { _id: product._id, isDeleted: false },
      { $inc: { quantity: qty } },
      { new: true, session }
    );

    const prevQty = updated.quantity - qty;
    const movement = await StockMovement.create(
      [
        {
          product: updated._id,
          productSnapshot: { sku: updated.sku, name: updated.name, unit: updated.unit },
          previousQuantity: prevQty,
          addedQuantity: qty,
          removedQuantity: 0,
          newQuantity: updated.quantity,
          movementType: 'stock_in',
          referenceType: 'manual',
          referenceId: referenceId.trim(),
          notes: notes.trim() || 'Stock added manually',
          performedBy: req.user._id,
        },
      ],
      { session }
    );

    return { product: updated, movement: movement[0] };
  });

  res.status(201).json({
    success: true,
    message: `Added ${qty} ${result.product.unit}(s) to ${result.product.name}.`,
    data: result,
  });
});

// @desc    Record Stock Out (remove damaged/issued/sold stock, never negative)
// @route   POST /api/stock/out
// @access  Private (Admin or canManageStock)
const stockOut = asyncHandler(async (req, res) => {
  const { productId, quantity, notes = '', referenceId = '' } = req.body;
  const qty = Number(quantity);

  if (Number.isNaN(qty) || qty <= 0) {
    res.status(400);
    throw new Error('Quantity to remove must be greater than zero.');
  }

  const result = await runWithTransaction(async (session) => {
    const existing = await Product.findOne({ _id: productId, isDeleted: false }).session(session);
    if (!existing) {
      res.status(404);
      throw new Error('Product not found.');
    }

    // Atomic conditional update prevents negative stock even under concurrent requests
    const updated = await Product.findOneAndUpdate(
      { _id: existing._id, isDeleted: false, quantity: { $gte: qty } },
      { $inc: { quantity: -qty } },
      { new: true, session }
    );

    if (!updated) {
      res.status(400);
      throw new Error(
        `Insufficient stock for "${existing.name}". Available: ${existing.quantity} ${existing.unit}(s), requested: ${qty}.`
      );
    }

    const prevQty = updated.quantity + qty;
    const movement = await StockMovement.create(
      [
        {
          product: updated._id,
          productSnapshot: { sku: updated.sku, name: updated.name, unit: updated.unit },
          previousQuantity: prevQty,
          addedQuantity: 0,
          removedQuantity: qty,
          newQuantity: updated.quantity,
          movementType: 'stock_out',
          referenceType: 'manual',
          referenceId: referenceId.trim(),
          notes: notes.trim() || 'Stock removed manually',
          performedBy: req.user._id,
        },
      ],
      { session }
    );

    return { product: updated, movement: movement[0] };
  });

  res.status(201).json({
    success: true,
    message: `Removed ${qty} ${result.product.unit}(s) from ${result.product.name}.`,
    data: result,
  });
});

// @desc    Adjust stock to an exact non-negative physical count
// @route   POST /api/stock/adjust
// @access  Private (Admin or canManageStock)
const adjustStock = asyncHandler(async (req, res) => {
  const { productId, newQuantity, notes = '' } = req.body;
  const targetQty = Number(newQuantity);

  if (Number.isNaN(targetQty) || targetQty < 0) {
    res.status(400);
    throw new Error('Adjusted stock quantity cannot be negative.');
  }

  const result = await runWithTransaction(async (session) => {
    const product = await Product.findOne({ _id: productId, isDeleted: false }).session(session);
    if (!product) {
      res.status(404);
      throw new Error('Product not found.');
    }

    const prevQty = product.quantity;
    if (prevQty === targetQty) {
      res.status(400);
      throw new Error('New quantity is identical to the current stock quantity.');
    }

    const added = targetQty > prevQty ? targetQty - prevQty : 0;
    const removed = targetQty < prevQty ? prevQty - targetQty : 0;

    product.quantity = targetQty;
    await product.save({ session });

    const movement = await StockMovement.create(
      [
        {
          product: product._id,
          productSnapshot: { sku: product.sku, name: product.name, unit: product.unit },
          previousQuantity: prevQty,
          addedQuantity: added,
          removedQuantity: removed,
          newQuantity: targetQty,
          movementType: 'adjustment',
          referenceType: 'manual',
          referenceId: '',
          notes: notes.trim() || 'Physical inventory count adjustment',
          performedBy: req.user._id,
        },
      ],
      { session }
    );

    return { product, movement: movement[0] };
  });

  res.status(201).json({
    success: true,
    message: `Adjusted ${result.product.name} stock to ${targetQty} ${result.product.unit}(s).`,
    data: result,
  });
});

// @desc    Get stock movement history
// @route   GET /api/stock/history
// @access  Private
const getStockHistory = asyncHandler(async (req, res) => {
  const { productId, movementType, startDate, endDate, search, page = 1, limit = 50 } = req.query;

  const filter = {};
  if (productId) filter.product = productId;
  if (movementType && movementType !== 'all') filter.movementType = movementType;

  if (startDate || endDate) {
    filter.movementDate = {};
    if (startDate) filter.movementDate.$gte = new Date(startDate);
    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      filter.movementDate.$lte = end;
    }
  }

  if (search && search.trim()) {
    const q = search.trim();
    filter.$or = [
      { 'productSnapshot.name': { $regex: q, $options: 'i' } },
      { 'productSnapshot.sku': { $regex: q, $options: 'i' } },
      { notes: { $regex: q, $options: 'i' } },
      { referenceId: { $regex: q, $options: 'i' } },
    ];
  }

  const pageNum = Math.max(Number(page) || 1, 1);
  const limitNum = Math.min(Math.max(Number(limit) || 50, 1), 200);
  const skip = (pageNum - 1) * limitNum;

  const [movements, total] = await Promise.all([
    StockMovement.find(filter)
      .sort({ movementDate: -1 })
      .skip(skip)
      .limit(limitNum)
      .populate('performedBy', 'name role'),
    StockMovement.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: movements,
    meta: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum) || 1,
    },
  });
});

// @desc    Get low-stock & out-of-stock alert products
// @route   GET /api/stock/alerts
// @access  Private
const getStockAlerts = asyncHandler(async (_req, res) => {
  const [lowStock, outOfStock] = await Promise.all([
    Product.find({
      isDeleted: false,
      $expr: {
        $and: [{ $gt: ['$quantity', 0] }, { $lte: ['$quantity', '$minStockLevel'] }],
      },
    })
      .sort({ quantity: 1 })
      .populate('category', 'name color')
      .populate('supplier', 'name phone'),
    Product.find({
      isDeleted: false,
      quantity: { $lte: 0 },
    })
      .sort({ name: 1 })
      .populate('category', 'name color')
      .populate('supplier', 'name phone'),
  ]);

  res.json({
    success: true,
    data: {
      lowStock,
      outOfStock,
      totalAlerts: lowStock.length + outOfStock.length,
    },
  });
});

module.exports = { stockIn, stockOut, adjustStock, getStockHistory, getStockAlerts };

