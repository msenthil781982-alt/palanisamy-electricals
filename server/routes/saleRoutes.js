const express = require('express');
const { body } = require('express-validator');
const {
  getSales,
  getSaleById,
  createSale,
  updateSaleStatus,
} = require('../controllers/saleController');
const { protect, requirePermission } = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();

router.use(protect);

router.get('/', getSales);
router.get('/:id', getSaleById);

router.post(
  '/',
  requirePermission('canManageSales'),
  [
    body('items').isArray({ min: 1 }).withMessage('At least one product is required'),
    body('discountValue').optional().isFloat({ min: 0 }).withMessage('Discount cannot be negative'),
    body('taxPercent').optional().isFloat({ min: 0, max: 100 }).withMessage('Tax must be between 0 and 100'),
  ],
  validate,
  createSale
);

router.patch('/:id', requirePermission('canManageSales'), updateSaleStatus);

module.exports = router;

