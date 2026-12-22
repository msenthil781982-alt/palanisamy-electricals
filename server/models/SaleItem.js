const mongoose = require('mongoose');

const saleItemSchema = new mongoose.Schema(
  {
    sale: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Sale',
      required: true,
      index: true,
    },
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
      index: true,
    },
    // Immutable snapshot so historical sales remain intact even if product is edited or deleted
    productSnapshot: {
      sku: { type: String, required: true },
      name: { type: String, required: true },
      brand: { type: String, default: '' },
      modelNumber: { type: String, default: '' },
      categoryName: { type: String, default: '' },
      unit: { type: String, default: 'piece' },
      purchasePrice: { type: Number, default: 0 },
    },
    quantity: {
      type: Number,
      required: true,
      min: [0.001, 'Quantity must be greater than zero'],
    },
    unitPrice: {
      type: Number,
      required: true,
      min: [0, 'Unit price cannot be negative'],
    },
    totalPrice: {
      type: Number,
      required: true,
      min: [0, 'Total price cannot be negative'],
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('SaleItem', saleItemSchema);

