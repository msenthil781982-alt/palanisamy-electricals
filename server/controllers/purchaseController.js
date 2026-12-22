const Purchase = require('../models/Purchase');
const Supplier = require('../models/Supplier');
const Product = require('../models/Product');
const StockMovement = require('../models/StockMovement');
const asyncHandler = require('../utils/asyncHandler');
const { runWithTransaction, generateDocNumber } = require('../utils/transaction');

// @desc    Get all purchases
// @route   GET /api/purchases
// @access  Private
const getPurchases = asyncHandler(async (req, res) => {
  const { supplierId, startDate, endDate, paymentStatus, search } = req.query;
  const filter = {};

  if (supplierId) filter.supplier = supplierId;
  if (paymentStatus && paymentStatus !== 'all') filter.paymentStatus = paymentStatus;
  if (startDate || endDate) {
    filter.purchaseDate = {};
    if (startDate) filter.purchaseDate.$gte = new Date(startDate);
    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      filter.purchaseDate.$lte = end;
    }
  }
  if (search && search.trim()) {
    const q = search.trim();
    filter.$or = [
      { purchaseNumber: { $regex: q, $options: 'i' } },
      { invoiceRef: { $regex: q, $options: 'i' } },
      { 'supplierSnapshot.name': { $regex: q, $options: 'i' } },
      { 'supplierSnapshot.companyName': { $regex: q, $options: 'i' } },
    ];
  }

  const purchases = await Purchase.find(filter)
    .sort({ purchaseDate: -1 })
    .populate('supplier', 'name companyName phone')
    .populate('recordedBy', 'name');

  res.json({ success: true, count: purchases.length, data: purchases });
});

// @desc    Record a purchase order and automatically increase product stock
// @route   POST /api/purchases
// @access  Private (Admin or canManageStock/canManageSuppliers)
const createPurchase = asyncHandler(async (req, res) => {
  const { supplierId, items, paymentStatus = 'paid', invoiceRef = '', notes = '', purchaseDate } = req.body;

  if (!Array.isArray(items) || items.length === 0) {
    res.status(400);
    throw new Error('Please add at least one product to the purchase.');
  }

  const purchaseNumber = generateDocNumber('PUR');

  const purchase = await runWithTransaction(async (session) => {
    const supplier = await Supplier.findById(supplierId).session(session);
    if (!supplier) {
      res.status(404);
      throw new Error('Supplier not found.');
    }

    const preparedItems = [];
    let totalAmount = 0;

    for (const line of items) {
      const qty = Number(line.quantity);
      const unitCost = Number(line.unitCost);
      if (!line.productId || Number.isNaN(qty) || qty <= 0 || Number.isNaN(unitCost) || unitCost < 0) {
        res.status(400);
        throw new Error('Invalid item quantity or unit cost.');
      }

      const product = await Product.findOne({ _id: line.productId, isDeleted: false }).session(session);
      if (!product) {
        res.status(404);
        throw new Error('One or more selected products were not found.');
      }

      const updatedProduct = await Product.findOneAndUpdate(
        { _id: product._id, isDeleted: false },
        { $inc: { quantity: qty }, $set: { purchasePrice: unitCost } },
        { new: true, session }
      );

      await Supplier.findByIdAndUpdate(
        supplier._id,
        { $addToSet: { productsSupplied: product._id } },
        { session }
      );

      const totalCost = Math.round(qty * unitCost * 100) / 100;
      totalAmount += totalCost;

      preparedItems.push({
        product: product._id,
        productSnapshot: { sku: product.sku, name: product.name, unit: product.unit },
        quantity: qty,
        unitCost,
        totalCost,
        previousQuantity: updatedProduct.quantity - qty,
        newQuantity: updatedProduct.quantity,
      });
    }

    const [created] = await Purchase.create(
      [
        {
          purchaseNumber,
          supplier: supplier._id,
          supplierSnapshot: {
            name: supplier.name,
            companyName: supplier.companyName || '',
            phone: supplier.phone || '',
          },
          items: preparedItems.map(({ product, productSnapshot, quantity, unitCost, totalCost }) => ({
            product,
            productSnapshot,
            quantity,
            unitCost,
            totalCost,
          })),
          totalAmount: Math.round(totalAmount * 100) / 100,
          paymentStatus,
          invoiceRef: invoiceRef.trim(),
          notes: notes.trim(),
          purchaseDate: purchaseDate ? new Date(purchaseDate) : new Date(),
          recordedBy: req.user._id,
        },
      ],
      { session }
    );

    await StockMovement.insertMany(
      preparedItems.map((item) => ({
        product: item.product,
        productSnapshot: item.productSnapshot,
        previousQuantity: item.previousQuantity,
        addedQuantity: item.quantity,
        removedQuantity: 0,
        newQuantity: item.newQuantity,
        movementType: 'purchase',
        referenceType: 'purchase',
        referenceId: purchaseNumber,
        notes: `Purchased from ${supplier.companyName || supplier.name}${invoiceRef ? ` (Ref: ${invoiceRef})` : ''}`,
        performedBy: req.user._id,
        movementDate: created.purchaseDate,
      })),
      { session }
    );

    return created;
  });

  res.status(201).json({
    success: true,
    message: `Purchase ${purchase.purchaseNumber} recorded and stock updated.`,
    data: purchase,
  });
});

module.exports = { getPurchases, createPurchase };

