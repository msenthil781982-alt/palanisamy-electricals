const Supplier = require('../models/Supplier');
const Purchase = require('../models/Purchase');
const Product = require('../models/Product');
const asyncHandler = require('../utils/asyncHandler');

// @desc    Get all suppliers with purchase summary
// @route   GET /api/suppliers
// @access  Private
const getSuppliers = asyncHandler(async (req, res) => {
  const { search } = req.query;
  const filter = {};
  if (search && search.trim()) {
    const q = search.trim();
    filter.$or = [
      { name: { $regex: q, $options: 'i' } },
      { companyName: { $regex: q, $options: 'i' } },
      { phone: { $regex: q, $options: 'i' } },
    ];
  }

  const [suppliers, purchaseStats] = await Promise.all([
    Supplier.find(filter)
      .sort({ name: 1 })
      .populate({ path: 'productsSupplied', match: { isDeleted: false }, select: 'sku name brand quantity unit' }),
    Purchase.aggregate([
      {
        $group: {
          _id: '$supplier',
          purchaseCount: { $sum: 1 },
          totalSpent: { $sum: '$totalAmount' },
          lastPurchaseDate: { $max: '$purchaseDate' },
        },
      },
    ]),
  ]);

  const statMap = new Map(purchaseStats.map((s) => [String(s._id), s]));

  const data = suppliers.map((sup) => {
    const st = statMap.get(String(sup._id)) || {
      purchaseCount: 0,
      totalSpent: 0,
      lastPurchaseDate: null,
    };
    return {
      ...sup.toObject(),
      purchaseCount: st.purchaseCount,
      totalSpent: Math.round(st.totalSpent * 100) / 100,
      lastPurchaseDate: st.lastPurchaseDate,
    };
  });

  res.json({ success: true, count: data.length, data });
});

// @desc    Get supplier details with full purchase history
// @route   GET /api/suppliers/:id
// @access  Private
const getSupplierById = asyncHandler(async (req, res) => {
  const supplier = await Supplier.findById(req.params.id).populate({
    path: 'productsSupplied',
    match: { isDeleted: false },
    select: 'sku name brand quantity unit purchasePrice',
  });

  if (!supplier) {
    res.status(404);
    throw new Error('Supplier not found.');
  }

  const purchases = await Purchase.find({ supplier: supplier._id })
    .sort({ purchaseDate: -1 })
    .populate('recordedBy', 'name');

  res.json({
    success: true,
    data: {
      ...supplier.toObject(),
      purchaseHistory: purchases,
    },
  });
});

// @desc    Create a supplier
// @route   POST /api/suppliers
// @access  Private (Admin or canManageSuppliers)
const createSupplier = asyncHandler(async (req, res) => {
  const { name, companyName, phone, email, address, gstNumber, notes, productsSupplied = [] } = req.body;

  const supplier = await Supplier.create({
    name: name.trim(),
    companyName: companyName?.trim() || '',
    phone: phone.trim(),
    email: email?.trim() || '',
    address: address?.trim() || '',
    gstNumber: gstNumber?.trim().toUpperCase() || '',
    notes: notes?.trim() || '',
    productsSupplied: Array.isArray(productsSupplied) ? productsSupplied : [],
  });

  res.status(201).json({
    success: true,
    message: 'Supplier added successfully.',
    data: supplier,
  });
});

// @desc    Update a supplier
// @route   PUT /api/suppliers/:id
// @access  Private (Admin or canManageSuppliers)
const updateSupplier = asyncHandler(async (req, res) => {
  const supplier = await Supplier.findById(req.params.id);
  if (!supplier) {
    res.status(404);
    throw new Error('Supplier not found.');
  }

  const { name, companyName, phone, email, address, gstNumber, notes, isActive, productsSupplied } = req.body;

  if (typeof name === 'string') supplier.name = name.trim();
  if (typeof companyName === 'string') supplier.companyName = companyName.trim();
  if (typeof phone === 'string') supplier.phone = phone.trim();
  if (typeof email === 'string') supplier.email = email.trim();
  if (typeof address === 'string') supplier.address = address.trim();
  if (typeof gstNumber === 'string') supplier.gstNumber = gstNumber.trim().toUpperCase();
  if (typeof notes === 'string') supplier.notes = notes.trim();
  if (typeof isActive === 'boolean') supplier.isActive = isActive;
  if (Array.isArray(productsSupplied)) supplier.productsSupplied = productsSupplied;

  await supplier.save();

  res.json({
    success: true,
    message: 'Supplier updated successfully.',
    data: supplier,
  });
});

// @desc    Delete a supplier (keeps historical purchases intact via snapshot)
// @route   DELETE /api/suppliers/:id
// @access  Private (Admin or canManageSuppliers)
const deleteSupplier = asyncHandler(async (req, res) => {
  const supplier = await Supplier.findById(req.params.id);
  if (!supplier) {
    res.status(404);
    throw new Error('Supplier not found.');
  }

  await Product.updateMany({ supplier: supplier._id }, { $set: { supplier: null } });
  await supplier.deleteOne();

  res.json({
    success: true,
    message: `Supplier "${supplier.name}" deleted.`,
  });
});

module.exports = { getSuppliers, getSupplierById, createSupplier, updateSupplier, deleteSupplier };

