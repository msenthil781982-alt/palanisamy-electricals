const express = require('express');
const { body } = require('express-validator');
const {
  stockIn,
  stockOut,
  adjustStock,
  getStockHistory,
  getStockAlerts,
} = require('../controllers/stockController');
const { protect, requirePermission } = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();

router.use(protect);

router.get('/history', getStockHistory);
router.get('/alerts', getStockAlerts);

router.post(
  '/in',
  requirePermission('canManageStock'),
  [
    body('productId').notEmpty().withMessage('Product is required'),
    body('quantity').isFloat({ gt: 0 }).withMessage('Quantity must be greater than zero'),
  ],
  validate,
  stockIn
);

router.post(
  '/out',
  requirePermission('canManageStock'),
  [
    body('productId').notEmpty().withMessage('Product is required'),
    body('quantity').isFloat({ gt: 0 }).withMessage('Quantity must be greater than zero'),
  ],
  validate,
  stockOut
);

router.post(
  '/adjust',
  requirePermission('canManageStock'),
  [
    body('productId').notEmpty().withMessage('Product is required'),
    body('newQuantity').isFloat({ min: 0 }).withMessage('New quantity cannot be negative'),
  ],
  validate,
  adjustStock
);

module.exports = router;

