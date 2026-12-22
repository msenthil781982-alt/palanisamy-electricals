import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Package,
  Boxes,
  Tags,
  AlertTriangle,
  PackageX,
  IndianRupee,
  Zap,
  Wallet,
  Plus,
  ShoppingCart,
  ArrowUpRight,
  ArrowDownLeft,
  RefreshCw,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import api, { formatINR, formatNumber, formatDateTime, getImageUrl } from '../services/api';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import { useTheme } from '../hooks/useTheme';
import { useAuth } from '../hooks/useAuth';

export function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [range, setRange] = useState(7);

  const { isDark } = useTheme();
  const { can } = useAuth();
  const navigate = useNavigate();

  const loadDashboard = useCallback(async (days = range) => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/dashboard?days=${days}`);
      setData(res.data.data);
    } catch (err) {
      setError(err.friendlyMessage || 'Failed to load dashboard metrics.');
    } finally {
      setLoading(false);
    }
  }, [range]);

  useEffect(() => {
    loadDashboard(range);
  }, [range, loadDashboard]);

  if (loading && !data) return <LoadingSpinner label="Loading live store metrics..." />;

  if (error && !data) {
    return (
      <div className="energy-card p-8 text-center">
        <p className="text-rose-500 font-semibold">{error}</p>
        <button onClick={() => loadDashboard(range)} className="btn-primary mt-4">
          Retry Connection
        </button>
      </div>
    );
  }

  const s = data?.summary || {};
  const axisColor = isDark ? '#94a3b8' : '#475569';
  const gridColor = isDark ? 'rgba(56,189,248,0.08)' : 'rgba(15,23,42,0.08)';
  const tooltipStyle = {
    backgroundColor: isDark ? '#0a132a' : '#ffffff',
    borderColor: isDark ? 'rgba(34,211,238,0.3)' : '#cbd5e1',
    borderRadius: '12px',
    color: isDark ? '#f8fafc' : '#0f172a',
    fontSize: '12px',
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Quick Actions Banner */}
      <div className="energy-card p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4 bg-gradient-to-r from-cyan-500/8 via-transparent to-violet-500/8">
        <div>
          <div className="flex items-center gap-2">
            <Zap className="w-4 h-4 text-amber-400" />
            <h2 className="font-display font-bold text-base text-slate-900 dark:text-white">
              PALANISAMMY ELECTRICALS — Live Control Center
            </h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Every figure below is aggregated directly from MongoDB in real time.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {can('canManageSales') && (
            <button onClick={() => navigate('/sales?new=1')} className="btn-primary py-2 px-3.5 text-xs">
              <ShoppingCart className="w-3.5 h-3.5" /> New Sale
            </button>
          )}
          {can('canManageProducts') && (
            <button onClick={() => navigate('/products?new=1')} className="btn-amber py-2 px-3.5 text-xs">
              <Plus className="w-3.5 h-3.5" /> Add Product
            </button>
          )}
          {can('canManageStock') && (
            <button onClick={() => navigate('/stock?action=in')} className="btn-secondary py-2 px-3.5 text-xs">
              <ArrowDownLeft className="w-3.5 h-3.5 text-emerald-500" /> Stock In
            </button>
          )}
          <button
            onClick={() => loadDashboard(range)}
            className="btn-secondary py-2 px-3 text-xs"
            title="Refresh dashboard"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* 8 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          title="Total Products"
          value={formatNumber(s.totalProducts)}
          subtitle="Active catalog SKUs"
          icon={Package}
          accent="cyan"
          onClick={() => navigate('/products')}
        />
        <StatCard
          title="Available Stock"
          value={formatNumber(s.totalAvailableStock)}
          subtitle="Total units on shelves"
          icon={Boxes}
          accent="violet"
          onClick={() => navigate('/stock')}
        />
        <StatCard
          title="Total Categories"
          value={formatNumber(s.totalCategories)}
          subtitle={`${formatNumber(s.totalSuppliers)} active suppliers`}
          icon={Tags}
          accent="cyan"
          onClick={() => navigate('/categories')}
        />
        <StatCard
          title="Inventory Value"
          value={formatINR(s.totalInventoryValue)}
          subtitle={`Retail value: ${formatINR(s.totalRetailValue)}`}
          icon={Wallet}
          accent="emerald"
          onClick={() => navigate('/reports')}
        />
        <StatCard
          title="Total Sales"
          value={formatINR(s.totalSales)}
          subtitle={`${formatNumber(s.totalTransactions)} completed invoices`}
          icon={IndianRupee}
          accent="emerald"
          onClick={() => navigate('/sales')}
        />
        <StatCard
          title="Today's Sales"
          value={formatINR(s.todaySales)}
          subtitle={`${formatNumber(s.todayTransactions)} sale(s) today`}
          icon={Zap}
          accent="amber"
          onClick={() => navigate('/sales')}
        />
        <StatCard
          title="Low Stock Products"
          value={formatNumber(s.lowStockProducts)}
          subtitle="At or below min threshold"
          icon={AlertTriangle}
          accent="amber"
          onClick={() => navigate('/stock?tab=alerts')}
        />
        <StatCard
          title="Out of Stock"
          value={formatNumber(s.outOfStockProducts)}
          subtitle="Needs immediate reorder"
          icon={PackageX}
          accent="rose"
          onClick={() => navigate('/stock?tab=alerts')}
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Sales Overview Area Chart */}
        <div className="energy-card p-5 xl:col-span-7 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">
                Sales Overview
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Daily net revenue trend from recorded invoices
              </p>
            </div>
            <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-navy-900 border border-slate-200 dark:border-navy-700">
              {[7, 14, 30].map((d) => (
                <button
                  key={d}
                  onClick={() => setRange(d)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
                    range === d
                      ? 'bg-cyan-400 text-navy-950 shadow'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {d}D
                </button>
              ))}
            </div>
          </div>

          <div className="h-[290px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data?.salesOverview || []} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="salesCyanGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#22d3ee" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#22d3ee" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                <XAxis dataKey="label" tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fill: axisColor, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => (v >= 1000 ? `₹${(v / 1000).toFixed(0)}k` : `₹${v}`)}
                />
                <Tooltip
                  contentStyle={tooltipStyle}
                  formatter={(value) => [formatINR(value), 'Revenue']}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#22d3ee"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#salesCyanGrad)"
                  activeDot={{ r: 5, fill: '#f59e0b', stroke: '#22d3ee', strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Stock Overview by Category Bar Chart */}
        <div className="energy-card p-5 xl:col-span-5 flex flex-col">
          <div className="mb-5">
            <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">
              Stock Overview by Category
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Top stocked electrical categories by unit count
            </p>
          </div>

          {(data?.stockOverview || []).length === 0 ? (
            <EmptyState title="No stock data yet" description="Add products to populate category stock charts." />
          ) : (
            <div className="h-[290px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={data.stockOverview}
                  layout="vertical"
                  margin={{ top: 5, right: 18, left: 10, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} horizontal={false} />
                  <XAxis type="number" tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={110}
                    tick={{ fill: axisColor, fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={tooltipStyle}
                    formatter={(val) => [`${formatNumber(val)} units`, 'Available Stock']}
                  />
                  <Bar dataKey="stockQty" radius={[0, 8, 8, 0]} barSize={18}>
                    {data.stockOverview.map((entry, idx) => (
                      <Cell key={entry._id || idx} fill={entry.color || '#06b6d4'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Bottom 3-Column Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Recent Transactions */}
        <div className="energy-card lg:col-span-5 overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-navy-700/80">
            <h3 className="font-display font-bold text-sm text-slate-900 dark:text-white">
              Recent Transactions
            </h3>
            <button
              onClick={() => navigate('/sales')}
              className="text-xs font-semibold text-cyan-600 dark:text-cyan-400 hover:underline flex items-center gap-1"
            >
              View all <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
          {(data?.recentTransactions || []).length === 0 ? (
            <EmptyState title="No sales yet" description="Create your first invoice to see it here." />
          ) : (
            <div className="divide-y divide-slate-200/70 dark:divide-navy-700/60">
              {data.recentTransactions.map((sale) => (
                <div
                  key={sale._id}
                  onClick={() => navigate('/sales')}
                  className="flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-slate-50 dark:hover:bg-navy-800/50 cursor-pointer transition-colors"
                >
                  <div className="min-w-0">
                    <p className="font-mono text-xs font-semibold text-cyan-600 dark:text-cyan-400">
                      {sale.invoiceNumber}
                    </p>
                    <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                      {sale.customerName}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {formatDateTime(sale.saleDate)}
                    </p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="font-display font-bold text-sm text-slate-900 dark:text-white">
                      {formatINR(sale.totalAmount)}
                    </p>
                    <div className="mt-1">
                      <StatusBadge status={sale.paymentStatus} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Low Stock Alerts */}
        <div className="energy-card lg:col-span-4 overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-navy-700/80">
            <h3 className="font-display font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-400" />
              Low & Out-of-Stock Alerts
            </h3>
            <button
              onClick={() => navigate('/stock?tab=alerts')}
              className="text-xs font-semibold text-amber-600 dark:text-amber-400 hover:underline"
            >
              Restock
            </button>
          </div>
          {(data?.lowStockAlerts || []).length === 0 ? (
            <EmptyState
              title="All stocked up!"
              description="Every product is currently above its minimum stock level."
            />
          ) : (
            <div className="divide-y divide-slate-200/70 dark:divide-navy-700/60">
              {data.lowStockAlerts.map((item) => (
                <div
                  key={item._id}
                  onClick={() => navigate('/stock?tab=alerts')}
                  className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-amber-500/5 cursor-pointer transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                      {item.name}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                      {item.sku} &bull; Min: {item.minStockLevel} {item.unit}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1 flex-shrink-0">
                    <span className={`font-display font-bold text-sm ${item.quantity <= 0 ? 'text-rose-500' : 'text-amber-500'}`}>
                      {item.quantity} {item.unit}
                    </span>
                    <StatusBadge status={item.quantity <= 0 ? 'out_of_stock' : 'low_stock'} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recently Added Products */}
        <div className="energy-card lg:col-span-3 overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-navy-700/80">
            <h3 className="font-display font-bold text-sm text-slate-900 dark:text-white">
              Recently Added
            </h3>
            <button
              onClick={() => navigate('/products')}
              className="text-xs font-semibold text-cyan-600 dark:text-cyan-400 hover:underline"
            >
              Catalog
            </button>
          </div>
          {(data?.recentlyAddedProducts || []).length === 0 ? (
            <EmptyState title="No products" description="Add electrical products to get started." />
          ) : (
            <div className="divide-y divide-slate-200/70 dark:divide-navy-700/60">
              {data.recentlyAddedProducts.map((p) => (
                <div
                  key={p._id}
                  className="flex items-center gap-3 px-4 py-3 hover:bg-slate-50 dark:hover:bg-navy-800/50 transition-colors"
                >
                  {p.image ? (
                    <img
                      src={getImageUrl(p.image)}
                      alt={p.name}
                      className="w-10 h-10 rounded-lg object-cover border border-slate-200 dark:border-navy-600 flex-shrink-0"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-lg bg-cyan-500/12 border border-cyan-500/20 flex items-center justify-center text-cyan-500 flex-shrink-0">
                      <Package className="w-4 h-4" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                      {p.name}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {p.brand} &bull; {formatINR(p.sellingPrice)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default DashboardPage;

