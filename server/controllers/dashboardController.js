const Product = require('../models/Product');
const Category = require('../models/Category');
const Sale = require('../models/Sale');
const StockMovement = require('../models/StockMovement');
const Supplier = require('../models/Supplier');
const asyncHandler = require('../utils/asyncHandler');

// @desc    Get live dashboard metrics and charts data from MongoDB
// @route   GET /api/dashboard
// @access  Private
const getDashboard = asyncHandler(async (req, res) => {
  const days = Math.min(Math.max(Number(req.query.days) || 7, 7), 90);

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const endOfToday = new Date();
  endOfToday.setHours(23, 59, 59, 999);

  const chartStart = new Date();
  chartStart.setHours(0, 0, 0, 0);
  chartStart.setDate(chartStart.getDate() - (days - 1));

  const [
    productStatsAgg,
    totalCategories,
    totalSuppliers,
    totalSalesAgg,
    todaySalesAgg,
    salesTrendAgg,
    stockByCategoryAgg,
    recentSales,
    recentProducts,
    lowStockProducts,
    recentMovements,
  ] = await Promise.all([
    Product.aggregate([
      { $match: { isDeleted: false } },
      {
        $group: {
          _id: null,
          totalProducts: { $sum: 1 },
          totalAvailableStock: { $sum: '$quantity' },
          totalInventoryValue: { $sum: { $multiply: ['$quantity', '$purchasePrice'] } },
          totalRetailValue: { $sum: { $multiply: ['$quantity', '$sellingPrice'] } },
          outOfStockCount: {
            $sum: { $cond: [{ $lte: ['$quantity', 0] }, 1, 0] },
          },
          lowStockCount: {
            $sum: {
              $cond: [
                { $and: [{ $gt: ['$quantity', 0] }, { $lte: ['$quantity', '$minStockLevel'] }] },
                1,
                0,
              ],
            },
          },
        },
      },
    ]),
    Category.countDocuments({ isActive: true }),
    Supplier.countDocuments({ isActive: true }),
    Sale.aggregate([
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: '$totalAmount' },
          totalTransactions: { $sum: 1 },
        },
      },
    ]),
    Sale.aggregate([
      { $match: { saleDate: { $gte: startOfToday, $lte: endOfToday } } },
      {
        $group: {
          _id: null,
          todayRevenue: { $sum: '$totalAmount' },
          todayTransactions: { $sum: 1 },
        },
      },
    ]),
    Sale.aggregate([
      { $match: { saleDate: { $gte: chartStart } } },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$saleDate' },
          },
          revenue: { $sum: '$totalAmount' },
          transactions: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Product.aggregate([
      { $match: { isDeleted: false } },
      {
        $group: {
          _id: '$category',
          stockQty: { $sum: '$quantity' },
          productCount: { $sum: 1 },
          inventoryValue: { $sum: { $multiply: ['$quantity', '$purchasePrice'] } },
        },
      },
      {
        $lookup: {
          from: 'categories',
          localField: '_id',
          foreignField: '_id',
          as: 'categoryInfo',
        },
      },
      { $unwind: { path: '$categoryInfo', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          _id: 1,
          name: { $ifNull: ['$categoryInfo.name', 'Uncategorized'] },
          color: { $ifNull: ['$categoryInfo.color', '#06b6d4'] },
          stockQty: 1,
          productCount: 1,
          inventoryValue: 1,
        },
      },
      { $sort: { stockQty: -1 } },
      { $limit: 8 },
    ]),
    Sale.find()
      .sort({ saleDate: -1 })
      .limit(6)
      .populate('soldBy', 'name')
      .select('invoiceNumber customerName totalAmount paymentMethod paymentStatus saleDate items'),
    Product.find({ isDeleted: false })
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('category', 'name color')
      .select('sku name brand quantity minStockLevel sellingPrice unit image createdAt category'),
    Product.find({
      isDeleted: false,
      $expr: { $lte: ['$quantity', '$minStockLevel'] },
    })
      .sort({ quantity: 1 })
      .limit(8)
      .populate('category', 'name')
      .select('sku name brand quantity minStockLevel unit category'),
    StockMovement.find()
      .sort({ movementDate: -1 })
      .limit(6)
      .populate('performedBy', 'name'),
  ]);

  const pStats = productStatsAgg[0] || {
    totalProducts: 0,
    totalAvailableStock: 0,
    totalInventoryValue: 0,
    totalRetailValue: 0,
    outOfStockCount: 0,
    lowStockCount: 0,
  };

  const sStats = totalSalesAgg[0] || { totalRevenue: 0, totalTransactions: 0 };
  const tStats = todaySalesAgg[0] || { todayRevenue: 0, todayTransactions: 0 };

  // Fill missing days in sales trend so chart axis is continuous
  const trendMap = new Map(salesTrendAgg.map((d) => [d._id, d]));
  const salesOverview = [];
  for (let i = 0; i < days; i++) {
    const dt = new Date(chartStart);
    dt.setDate(chartStart.getDate() + i);
    const key = dt.toISOString().slice(0, 10);
    const entry = trendMap.get(key);
    salesOverview.push({
      date: key,
      label: dt.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' }),
      revenue: entry ? Math.round(entry.revenue * 100) / 100 : 0,
      transactions: entry ? entry.transactions : 0,
    });
  }

  res.json({
    success: true,
    data: {
      summary: {
        totalProducts: pStats.totalProducts,
        totalAvailableStock: pStats.totalAvailableStock,
        totalCategories,
        totalSuppliers,
        lowStockProducts: pStats.lowStockCount,
        outOfStockProducts: pStats.outOfStockCount,
        totalSales: Math.round(sStats.totalRevenue * 100) / 100,
        totalTransactions: sStats.totalTransactions,
        todaySales: Math.round(tStats.todayRevenue * 100) / 100,
        todayTransactions: tStats.todayTransactions,
        totalInventoryValue: Math.round(pStats.totalInventoryValue * 100) / 100,
        totalRetailValue: Math.round(pStats.totalRetailValue * 100) / 100,
      },
      salesOverview,
      stockOverview: stockByCategoryAgg,
      recentTransactions: recentSales,
      recentlyAddedProducts: recentProducts,
      lowStockAlerts: lowStockProducts,
      recentMovements,
    },
  });
});

module.exports = { getDashboard };

