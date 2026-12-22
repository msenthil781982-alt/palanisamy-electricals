const express = require('express');
const { body } = require('express-validator');
const { getPurchases, createPurchase } = require('../controllers/purchaseController');
const { protect, requirePermission } = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();

router.use(protect);

router.get('/', getPurchases);

router.post(
  '/',
  requirePermission('canManageStock'),
  [
    body('supplierId').notEmpty().withMessage('Supplier is required'),
    body('items').isArray({ min: 1 }).withMessage('At least one product item is required'),
  ],
  validate,
  createPurchase
);

module.exports = router;

