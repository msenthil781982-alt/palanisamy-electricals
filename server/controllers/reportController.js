const Sale = require('../models/Sale');
const SaleItem = require('../models/SaleItem');
const Product = require('../models/Product');
const Purchase = require('../models/Purchase');
const asyncHandler = require('../utils/asyncHandler');

const buildDateMatch = (field, startDate, endDate) => {
  const match = {};
  if (startDate || endDate) {
    match[field] = {};
    if (startDate) match[field].$gte = new Date(startDate);
    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      match[field].$lte = end;
    }
  }
  return match;
};

// RFC-4180 CSV escaping helper
const toCsv = (headers, rows) => {
  const escape = (val) => {
    const str = val === null || val === undefined ? '' : String(val);
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const headerLine = headers.map((h) => escape(h.label)).join(',');
  const dataLines = rows.map((row) => headers.map((h) => escape(row[h.key])).join(','));
  return [headerLine, ...dataLines].join('\r\n');
};

// @desc    Generate report data by type
// @route   GET /api/reports/:type
// @access  Private (Admin or canViewReports)
const getReport = asyncHandler(async (req, res) => {
  const { type } = req.params;
  const { startDate, endDate, format } = req.query;

  let title = '';
  let headers = [];
  let rows = [];
  let summary = {};

  switch (type) {
    case 'daily-sales': {
      title = 'Daily Sales Report';
      const match = buildDateMatch('saleDate', startDate, endDate);
      const agg = await Sale.aggregate([
        { $match: match },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$saleDate' } },
            transactions: { $sum: 1 },
            subtotal: { $sum: '$subtotal' },
            discounts: { $sum: '$discountAmount' },
            revenue: { $sum: '$totalAmount' },
          },
        },
        { $sort: { _id: -1 } },
      ]);
      headers = [
        { key: 'date', label: 'Date' },
        { key: 'transactions', label: 'Transactions' },
        { key: 'subtotal', label: 'Subtotal (INR)' },
        { key: 'discounts', label: 'Discounts (INR)' },
        { key: 'revenue', label: 'Net Sales (INR)' },
      ];
      rows = agg.map((d) => ({
        date: d._id,
        transactions: d.transactions,
        subtotal: Math.round(d.subtotal * 100) / 100,
        discounts: Math.round(d.discounts * 100) / 100,
        revenue: Math.round(d.revenue * 100) / 100,
      }));
      summary = {
        totalDays: rows.length,
        totalTransactions: rows.reduce((s, r) => s + r.transactions, 0),
        totalRevenue: Math.round(rows.reduce((s, r) => s + r.revenue, 0) * 100) / 100,
      };
      break;
    }

    case 'monthly-sales': {
      title = 'Monthly Sales Report';
      const match = buildDateMatch('saleDate', startDate, endDate);
      const agg = await Sale.aggregate([
        { $match: match },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m', date: '$saleDate' } },
            transactions: { $sum: 1 },
            subtotal: { $sum: '$subtotal' },
            discounts: { $sum: '$discountAmount' },
            revenue: { $sum: '$totalAmount' },
          },
        },
        { $sort: { _id: -1 } },
      ]);
      headers = [
        { key: 'month', label: 'Month' },
        { key: 'transactions', label: 'Transactions' },
        { key: 'subtotal', label: 'Subtotal (INR)' },
        { key: 'discounts', label: 'Discounts (INR)' },
        { key: 'revenue', label: 'Net Sales (INR)' },
      ];
      rows = agg.map((d) => ({
        month: d._id,
        transactions: d.transactions,
        subtotal: Math.round(d.subtotal * 100) / 100,
        discounts: Math.round(d.discounts * 100) / 100,
        revenue: Math.round(d.revenue * 100) / 100,
      }));
      summary = {
        totalMonths: rows.length,
        totalTransactions: rows.reduce((s, r) => s + r.transactions, 0),
        totalRevenue: Math.round(rows.reduce((s, r) => s + r.revenue, 0) * 100) / 100,
      };
      break;
    }

    case 'product-stock': {
      title = 'Product Stock Report';
      const products = await Product.find({ isDeleted: false })
        .populate('category', 'name')
        .sort({ name: 1 });
      headers = [
        { key: 'sku', label: 'SKU' },
        { key: 'name', label: 'Product Name' },
        { key: 'category', label: 'Category' },
        { key: 'brand', label: 'Brand' },
        { key: 'quantity', label: 'Quantity' },
        { key: 'unit', label: 'Unit' },
        { key: 'minStockLevel', label: 'Min Level' },
        { key: 'status', label: 'Status' },
      ];
      rows = products.map((p) => ({
        sku: p.sku,
        name: p.name,
        category: p.category?.name || 'Uncategorized',
        brand: p.brand,
        quantity: p.quantity,
        unit: p.unit,
        minStockLevel: p.minStockLevel,
        status: p.quantity <= 0 ? 'Out of Stock' : p.quantity <= p.minStockLevel ? 'Low Stock' : 'In Stock',
      }));
      summary = {
        totalProducts: rows.length,
        totalUnits: rows.reduce((s, r) => s + r.quantity, 0),
      };
      break;
    }

    case 'low-stock': {
      title = 'Low Stock Report';
      const products = await Product.find({
        isDeleted: false,
        $expr: {
          $and: [{ $gt: ['$quantity', 0] }, { $lte: ['$quantity', '$minStockLevel'] }],
        },
      })
        .populate('category', 'name')
        .populate('supplier', 'name phone')
        .sort({ quantity: 1 });
      headers = [
        { key: 'sku', label: 'SKU' },
        { key: 'name', label: 'Product Name' },
        { key: 'category', label: 'Category' },
        { key: 'quantity', label: 'Available' },
        { key: 'minStockLevel', label: 'Min Level' },
        { key: 'shortage', label: 'Suggested Reorder' },
        { key: 'supplier', label: 'Supplier' },
      ];
      rows = products.map((p) => ({
        sku: p.sku,
        name: p.name,
        category: p.category?.name || '',
        quantity: p.quantity,
        minStockLevel: p.minStockLevel,
        shortage: Math.max(p.minStockLevel * 2 - p.quantity, 1),
        supplier: p.supplier ? `${p.supplier.name} (${p.supplier.phone})` : 'Unassigned',
      }));
      summary = { lowStockCount: rows.length };
      break;
    }

    case 'out-of-stock': {
      title = 'Out of Stock Report';
      const products = await Product.find({ isDeleted: false, quantity: { $lte: 0 } })
        .populate('category', 'name')
        .populate('supplier', 'name phone')
        .sort({ name: 1 });
      headers = [
        { key: 'sku', label: 'SKU' },
        { key: 'name', label: 'Product Name' },
        { key: 'category', label: 'Category' },
        { key: 'brand', label: 'Brand' },
        { key: 'minStockLevel', label: 'Min Level' },
        { key: 'supplier', label: 'Supplier' },
      ];
      rows = products.map((p) => ({
        sku: p.sku,
        name: p.name,
        category: p.category?.name || '',
        brand: p.brand,
        minStockLevel: p.minStockLevel,
        supplier: p.supplier ? `${p.supplier.name} (${p.supplier.phone})` : 'Unassigned',
      }));
      summary = { outOfStockCount: rows.length };
      break;
    }

    case 'purchases': {
      title = 'Purchase Report';
      const match = buildDateMatch('purchaseDate', startDate, endDate);
      const purchases = await Purchase.find(match).sort({ purchaseDate: -1 });
      headers = [
        { key: 'purchaseNumber', label: 'Purchase #' },
        { key: 'date', label: 'Date' },
        { key: 'supplier', label: 'Supplier' },
        { key: 'invoiceRef', label: 'Invoice Ref' },
        { key: 'itemCount', label: 'Items' },
        { key: 'paymentStatus', label: 'Payment Status' },
        { key: 'totalAmount', label: 'Total Amount (INR)' },
      ];
      rows = purchases.map((p) => ({
        purchaseNumber: p.purchaseNumber,
        date: new Date(p.purchaseDate).toISOString().slice(0, 10),
        supplier: p.supplierSnapshot?.companyName || p.supplierSnapshot?.name || 'Supplier',
        invoiceRef: p.invoiceRef || '-',
        itemCount: p.items.length,
        paymentStatus: p.paymentStatus,
        totalAmount: Math.round(p.totalAmount * 100) / 100,
      }));
      summary = {
        totalPurchases: rows.length,
        totalSpent: Math.round(rows.reduce((s, r) => s + r.totalAmount, 0) * 100) / 100,
      };
      break;
    }

    case 'inventory-valuation': {
      title = 'Inventory Valuation Report';
      const products = await Product.find({ isDeleted: false })
        .populate('category', 'name')
        .sort({ name: 1 });
      headers = [
        { key: 'sku', label: 'SKU' },
        { key: 'name', label: 'Product Name' },
        { key: 'category', label: 'Category' },
        { key: 'quantity', label: 'Qty' },
        { key: 'purchasePrice', label: 'Cost Price (INR)' },
        { key: 'sellingPrice', label: 'Sell Price (INR)' },
        { key: 'costValue', label: 'Cost Valuation (INR)' },
        { key: 'retailValue', label: 'Retail Valuation (INR)' },
      ];
      rows = products.map((p) => ({
        sku: p.sku,
        name: p.name,
        category: p.category?.name || '',
        quantity: p.quantity,
        purchasePrice: p.purchasePrice,
        sellingPrice: p.sellingPrice,
        costValue: Math.round(p.quantity * p.purchasePrice * 100) / 100,
        retailValue: Math.round(p.quantity * p.sellingPrice * 100) / 100,
      }));
      const totalCost = rows.reduce((s, r) => s + r.costValue, 0);
      const totalRetail = rows.reduce((s, r) => s + r.retailValue, 0);
      summary = {
        totalCostValue: Math.round(totalCost * 100) / 100,
        totalRetailValue: Math.round(totalRetail * 100) / 100,
        potentialProfit: Math.round((totalRetail - totalCost) * 100) / 100,
      };
      break;
    }

    case 'best-selling': {
      title = 'Best-Selling Products Report';
      const match = buildDateMatch('createdAt', startDate, endDate);
      const agg = await SaleItem.aggregate([
        { $match: match },
        {
          $group: {
            _id: '$productSnapshot.sku',
            name: { $first: '$productSnapshot.name' },
            brand: { $first: '$productSnapshot.brand' },
            unit: { $first: '$productSnapshot.unit' },
            totalSoldQty: { $sum: '$quantity' },
            totalRevenue: { $sum: '$totalPrice' },
            totalCost: {
              $sum: { $multiply: ['$quantity', { $ifNull: ['$productSnapshot.purchasePrice', 0] }] },
            },
          },
        },
        { $sort: { totalRevenue: -1 } },
        { $limit: 50 },
      ]);
      headers = [
        { key: 'sku', label: 'SKU' },
        { key: 'name', label: 'Product Name' },
        { key: 'brand', label: 'Brand' },
        { key: 'totalSoldQty', label: 'Units Sold' },
        { key: 'unit', label: 'Unit' },
        { key: 'totalRevenue', label: 'Revenue (INR)' },
        { key: 'estimatedProfit', label: 'Est. Profit (INR)' },
      ];
      rows = agg.map((item) => ({
        sku: item._id,
        name: item.name,
        brand: item.brand || '',
        totalSoldQty: item.totalSoldQty,
        unit: item.unit || 'piece',
        totalRevenue: Math.round(item.totalRevenue * 100) / 100,
        estimatedProfit: Math.round((item.totalRevenue - item.totalCost) * 100) / 100,
      }));
      summary = {
        productsCount: rows.length,
        totalRevenue: Math.round(rows.reduce((s, r) => s + r.totalRevenue, 0) * 100) / 100,
        totalEstimatedProfit: Math.round(rows.reduce((s, r) => s + r.estimatedProfit, 0) * 100) / 100,
      };
      break;
    }

    default:
      res.status(400);
      throw new Error(`Unknown report type: "${type}".`);
  }

  if (format === 'csv') {
    const csv = toCsv(headers, rows);
    const filename = `palanisammy-${type}-${new Date().toISOString().slice(0, 10)}.csv`;
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    return res.send(csv);
  }

  res.json({
    success: true,
    data: {
      type,
      title,
      generatedAt: new Date().toISOString(),
      headers,
      rows,
      summary,
    },
  });
});

module.exports = { getReport };

