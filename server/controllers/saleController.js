const Sale = require('../models/Sale');
const SaleItem = require('../models/SaleItem');
const Product = require('../models/Product');
const StockMovement = require('../models/StockMovement');
const asyncHandler = require('../utils/asyncHandler');
const { runWithTransaction, generateDocNumber } = require('../utils/transaction');

// @desc    Get all sales with filters & pagination
// @route   GET /api/sales
// @access  Private
const getSales = asyncHandler(async (req, res) => {
  const { search, paymentMethod, paymentStatus, startDate, endDate, page = 1, limit = 30 } = req.query;

  const filter = {};
  if (search && search.trim()) {
    const q = search.trim();
    filter.$or = [
      { invoiceNumber: { $regex: q, $options: 'i' } },
      { customerName: { $regex: q, $options: 'i' } },
      { customerPhone: { $regex: q, $options: 'i' } },
    ];
  }
  if (paymentMethod && paymentMethod !== 'all') filter.paymentMethod = paymentMethod;
  if (paymentStatus && paymentStatus !== 'all') filter.paymentStatus = paymentStatus;

  if (startDate || endDate) {
    filter.saleDate = {};
    if (startDate) filter.saleDate.$gte = new Date(startDate);
    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      filter.saleDate.$lte = end;
    }
  }

  const pageNum = Math.max(Number(page) || 1, 1);
  const limitNum = Math.min(Math.max(Number(limit) || 30, 1), 200);
  const skip = (pageNum - 1) * limitNum;

  const [sales, total] = await Promise.all([
    Sale.find(filter)
      .sort({ saleDate: -1 })
      .skip(skip)
      .limit(limitNum)
      .populate('soldBy', 'name role')
      .populate({ path: 'items', select: 'productSnapshot quantity unitPrice totalPrice product' }),
    Sale.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: sales,
    meta: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum) || 1,
    },
  });
});

// @desc    Get single sale invoice details
// @route   GET /api/sales/:id
// @access  Private
const getSaleById = asyncHandler(async (req, res) => {
  const sale = await Sale.findById(req.params.id)
    .populate('soldBy', 'name email role')
    .populate('items');

  if (!sale) {
    res.status(404);
    throw new Error('Sale invoice not found.');
  }

  res.json({ success: true, data: sale });
});

// @desc    Create a new sale with atomic stock decrements & stock movement logs
// @route   POST /api/sales
// @access  Private (Admin or canManageSales)
const createSale = asyncHandler(async (req, res) => {
  const {
    customerName = 'Walk-in Customer',
    customerPhone = '',
    customerEmail = '',
    customerAddress = '',
    items,
    discountType = 'fixed',
    discountValue = 0,
    taxPercent = 0,
    paymentMethod = 'cash',
    paymentStatus = 'paid',
    notes = '',
    saleDate,
  } = req.body;

  if (!Array.isArray(items) || items.length === 0) {
    res.status(400);
    throw new Error('Please add at least one product to the sale.');
  }

  // Merge duplicate product lines so stock check & decrement are exact
  const mergedMap = new Map();
  for (const line of items) {
    const qty = Number(line.quantity);
    if (!line.productId || Number.isNaN(qty) || qty <= 0) {
      res.status(400);
      throw new Error('Each sale item must have a valid product and quantity greater than zero.');
    }
    const prev = mergedMap.get(String(line.productId));
    if (prev) {
      prev.quantity += qty;
    } else {
      mergedMap.set(String(line.productId), {
        productId: String(line.productId),
        quantity: qty,
        unitPrice: line.unitPrice !== undefined ? Number(line.unitPrice) : null,
      });
    }
  }

  const normalizedLines = Array.from(mergedMap.values());
  const invoiceNumber = generateDocNumber('INV');

  // Track decrements for manual compensation if running on standalone MongoDB without transactions
  const appliedDecrements = [];
  let createdSaleId = null;

  try {
    const populatedSale = await runWithTransaction(async (session) => {
      const prepared = [];
      let subtotal = 0;

      for (const line of normalizedLines) {
        const productDoc = await Product.findOne({ _id: line.productId, isDeleted: false })
          .populate('category', 'name')
          .session(session);

        if (!productDoc) {
          res.status(404);
          throw new Error('One or more selected products are no longer available.');
        }

        const price =
          line.unitPrice !== null && !Number.isNaN(line.unitPrice) && line.unitPrice >= 0
            ? line.unitPrice
            : productDoc.sellingPrice;

        // Atomic conditional decrement guarantees stock never drops below zero
        const updatedProduct = await Product.findOneAndUpdate(
          { _id: productDoc._id, isDeleted: false, quantity: { $gte: line.quantity } },
          { $inc: { quantity: -line.quantity } },
          { new: true, session }
        );

        if (!updatedProduct) {
          res.status(400);
          throw new Error(
            `Insufficient stock for "${productDoc.name}". Available: ${productDoc.quantity} ${productDoc.unit}(s), requested: ${line.quantity}.`
          );
        }

        if (!session) {
          appliedDecrements.push({ productId: productDoc._id, quantity: line.quantity });
        }

        const lineTotal = Math.round(line.quantity * price * 100) / 100;
        subtotal += lineTotal;

        prepared.push({
          productDoc,
          updatedProduct,
          quantity: line.quantity,
          unitPrice: price,
          totalPrice: lineTotal,
        });
      }

      subtotal = Math.round(subtotal * 100) / 100;

      const discVal = Math.max(Number(discountValue) || 0, 0);
      let discountAmount = discountType === 'percent' ? (subtotal * Math.min(discVal, 100)) / 100 : discVal;
      discountAmount = Math.min(Math.round(discountAmount * 100) / 100, subtotal);

      const taxable = Math.max(subtotal - discountAmount, 0);
      const safeTaxPct = Math.min(Math.max(Number(taxPercent) || 0, 0), 100);
      const taxAmount = Math.round(((taxable * safeTaxPct) / 100) * 100) / 100;
      const totalAmount = Math.round((taxable + taxAmount) * 100) / 100;

      const [sale] = await Sale.create(
        [
          {
            invoiceNumber,
            customerName: customerName?.trim() || 'Walk-in Customer',
            customerPhone: customerPhone?.trim() || '',
            customerEmail: customerEmail?.trim() || '',
            customerAddress: customerAddress?.trim() || '',
            subtotal,
            discountType: discountType === 'percent' ? 'percent' : 'fixed',
            discountValue: discVal,
            discountAmount,
            taxPercent: safeTaxPct,
            taxAmount,
            totalAmount,
            paymentMethod,
            paymentStatus,
            notes: notes?.trim() || '',
            soldBy: req.user._id,
            saleDate: saleDate ? new Date(saleDate) : new Date(),
            items: [],
          },
        ],
        { session }
      );
      createdSaleId = sale._id;

      const saleItemDocs = await SaleItem.insertMany(
        prepared.map((p) => ({
          sale: sale._id,
          product: p.productDoc._id,
          productSnapshot: {
            sku: p.productDoc.sku,
            name: p.productDoc.name,
            brand: p.productDoc.brand,
            modelNumber: p.productDoc.modelNumber,
            categoryName: p.productDoc.category?.name || '',
            unit: p.productDoc.unit,
            purchasePrice: p.productDoc.purchasePrice,
          },
          quantity: p.quantity,
          unitPrice: p.unitPrice,
          totalPrice: p.totalPrice,
        })),
        { session }
      );

      sale.items = saleItemDocs.map((d) => d._id);
      await sale.save({ session });

      await StockMovement.insertMany(
        prepared.map((p) => ({
          product: p.productDoc._id,
          productSnapshot: {
            sku: p.productDoc.sku,
            name: p.productDoc.name,
            unit: p.productDoc.unit,
          },
          previousQuantity: p.updatedProduct.quantity + p.quantity,
          addedQuantity: 0,
          removedQuantity: p.quantity,
          newQuantity: p.updatedProduct.quantity,
          movementType: 'sale',
          referenceType: 'sale',
          referenceId: invoiceNumber,
          notes: `Sold via invoice ${invoiceNumber} to ${sale.customerName}`,
          performedBy: req.user._id,
          movementDate: sale.saleDate,
        })),
        { session }
      );

      return sale;
    });

    const fullSale = await Sale.findById(populatedSale._id)
      .populate('soldBy', 'name email role')
      .populate('items');

    res.status(201).json({
      success: true,
      message: `Sale ${fullSale.invoiceNumber} completed successfully.`,
      data: fullSale,
    });
  } catch (err) {
    // Manual rollback compensation for standalone MongoDB when no ACID session was active
    if (appliedDecrements.length > 0) {
      await Promise.all(
        appliedDecrements.map((d) =>
          Product.findByIdAndUpdate(d.productId, { $inc: { quantity: d.quantity } })
        )
      );
    }
    if (createdSaleId) {
      await SaleItem.deleteMany({ sale: createdSaleId }).catch(() => {});
      await StockMovement.deleteMany({ referenceId: invoiceNumber }).catch(() => {});
      await Sale.findByIdAndDelete(createdSaleId).catch(() => {});
    }
    throw err;
  }
});

// @desc    Update sale payment status / notes
// @route   PATCH /api/sales/:id
// @access  Private (Admin or canManageSales)
const updateSaleStatus = asyncHandler(async (req, res) => {
  const sale = await Sale.findById(req.params.id);
  if (!sale) {
    res.status(404);
    throw new Error('Sale not found.');
  }

  if (req.body.paymentStatus) sale.paymentStatus = req.body.paymentStatus;
  if (req.body.paymentMethod) sale.paymentMethod = req.body.paymentMethod;
  if (typeof req.body.notes === 'string') sale.notes = req.body.notes.trim();

  await sale.save();

  res.json({
    success: true,
    message: 'Sale updated.',
    data: sale,
  });
});

module.exports = { getSales, getSaleById, createSale, updateSaleStatus };

