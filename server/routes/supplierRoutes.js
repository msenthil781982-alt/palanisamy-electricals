const express = require('express');
const { body } = require('express-validator');
const {
  getSuppliers,
  getSupplierById,
  createSupplier,
  updateSupplier,
  deleteSupplier,
} = require('../controllers/supplierController');
const { protect, requirePermission } = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();

router.use(protect);

router.get('/', getSuppliers);
router.get('/:id', getSupplierById);

router.post(
  '/',
  requirePermission('canManageSuppliers'),
  [
    body('name').trim().notEmpty().withMessage('Supplier name is required'),
    body('phone').trim().notEmpty().withMessage('Phone number is required'),
  ],
  validate,
  createSupplier
);

router.put('/:id', requirePermission('canManageSuppliers'), updateSupplier);
router.delete('/:id', requirePermission('canManageSuppliers'), deleteSupplier);

module.exports = router;

