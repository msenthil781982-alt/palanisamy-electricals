const mongoose = require('mongoose');

const stockMovementSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
      index: true,
    },
    productSnapshot: {
      sku: { type: String, required: true },
      name: { type: String, required: true },
      unit: { type: String, default: 'piece' },
    },
    previousQuantity: {
      type: Number,
      required: true,
      min: [0, 'Previous quantity cannot be negative'],
    },
    addedQuantity: {
      type: Number,
      default: 0,
      min: [0, 'Added quantity cannot be negative'],
    },
    removedQuantity: {
      type: Number,
      default: 0,
      min: [0, 'Removed quantity cannot be negative'],
    },
    newQuantity: {
      type: Number,
      required: true,
      min: [0, 'New quantity cannot be negative'],
    },
    movementType: {
      type: String,
      enum: ['stock_in', 'stock_out', 'adjustment', 'sale', 'purchase', 'initial'],
      required: true,
      index: true,
    },
    referenceType: {
      type: String,
      enum: ['sale', 'purchase', 'manual', 'product'],
      default: 'manual',
    },
    referenceId: {
      type: String,
      default: '',
    },
    notes: {
      type: String,
      trim: true,
      default: '',
      maxlength: [500, 'Notes cannot exceed 500 characters'],
    },
    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    movementDate: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('StockMovement', stockMovementSchema);

