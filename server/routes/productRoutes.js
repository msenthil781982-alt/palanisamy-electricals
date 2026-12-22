const express = require('express');
const { body } = require('express-validator');
const {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
} = require('../controllers/productController');
const { protect, requirePermission } = require('../middleware/auth');
const { upload } = require('../middleware/upload');
const validate = require('../middleware/validate');

const router = express.Router();

router.use(protect);

router.get('/', getProducts);
router.get('/:id', getProductById);

router.post(
  '/',
  requirePermission('canManageProducts'),
  upload.single('image'),
  [
    body('sku').trim().notEmpty().withMessage('SKU is required'),
    body('name').trim().notEmpty().withMessage('Product name is required'),
    body('category').notEmpty().withMessage('Category is required'),
    body('brand').trim().notEmpty().withMessage('Brand is required'),
    body('purchasePrice').isFloat({ min: 0 }).withMessage('Purchase price must be 0 or greater'),
    body('sellingPrice').isFloat({ min: 0 }).withMessage('Selling price must be 0 or greater'),
    body('quantity').optional().isFloat({ min: 0 }).withMessage('Quantity cannot be negative'),
    body('minStockLevel').optional().isFloat({ min: 0 }).withMessage('Minimum stock level cannot be negative'),
  ],
  validate,
  createProduct
);

router.put(
  '/:id',
  requirePermission('canManageProducts'),
  upload.single('image'),
  [
    body('purchasePrice').optional().isFloat({ min: 0 }).withMessage('Purchase price must be 0 or greater'),
    body('sellingPrice').optional().isFloat({ min: 0 }).withMessage('Selling price must be 0 or greater'),
    body('minStockLevel').optional().isFloat({ min: 0 }).withMessage('Minimum stock level cannot be negative'),
  ],
  validate,
  updateProduct
);

router.delete('/:id', requirePermission('canManageProducts'), deleteProduct);

module.exports = router;

