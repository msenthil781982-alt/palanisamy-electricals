import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ArrowDownLeft,
  ArrowUpRight,
  SlidersHorizontal,
  History,
  AlertTriangle,
  PackageX,
  Search,
} from 'lucide-react';
import api, { formatDateTime } from '../services/api';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import { useToast } from '../hooks/useToast';
import { useAuth } from '../hooks/useAuth';

const notifyInventoryChanged = () => window.dispatchEvent(new Event('pe:inventory-changed'));

export function StockPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') || (searchParams.get('action') ? 'operations' : 'operations');

  const [tab, setTab] = useState(initialTab);
  const [mode, setMode] = useState(searchParams.get('action') || 'in'); // in | out | adjust
  const [products, setProducts] = useState([]);
  const [history, setHistory] = useState([]);
  const [alerts, setAlerts] = useState({ lowStock: [], outOfStock: [] });
  const [loading, setLoading] = useState(true);

  const [productId, setProductId] = useState('');
  const [quantity, setQuantity] = useState('');
  const [referenceId, setReferenceId] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [historySearch, setHistorySearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');

  const toast = useToast();
  const { can } = useAuth();
  const canManage = can('canManageStock');

  const selectedProduct = products.find((p) => p._id === productId) || null;

  const loadProducts = useCallback(async () => {
    const res = await api.get('/products?limit=200&sortBy=name&order=asc');
    setProducts(res.data.data || []);
  }, []);

  const loadHistory = useCallback(async () => {
    const params = new URLSearchParams({ limit: '100' });
    if (typeFilter !== 'all') params.set('movementType', typeFilter);
    if (historySearch.trim()) params.set('search', historySearch.trim());
    const res = await api.get(`/stock/history?${params.toString()}`);
    setHistory(res.data.data || []);
  }, [typeFilter, historySearch]);

  const loadAlerts = useCallback(async () => {
    const res = await api.get('/stock/alerts');
    setAlerts(res.data.data || { lowStock: [], outOfStock: [] });
  }, []);

  const refreshAll = useCallback(async () => {
    setLoading(true);
    try {
      await Promise.all([loadProducts(), loadHistory(), loadAlerts()]);
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to load stock data.');
    } finally {
      setLoading(false);
    }
  }, [loadProducts, loadHistory, loadAlerts, toast]);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  useEffect(() => {
    const t = searchParams.get('tab');
    const a = searchParams.get('action');
    if (t) setTab(t);
    if (a === 'in' || a === 'out' || a === 'adjust') {
      setMode(a);
      setTab('operations');
    }
  }, [searchParams]);

  const handleTabChange = (nextTab) => {
    setTab(nextTab);
    setSearchParams({ tab: nextTab }, { replace: true });
  };

  const quickRestock = (prod) => {
    setProductId(prod._id);
    setMode('in');
    setQuantity(String(Math.max(prod.minStockLevel * 2 - prod.quantity, 5)));
    setNotes('Restock from alert queue');
    setTab('operations');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!productId) return toast.error('Please select a product.');
    const qtyNum = Number(quantity);
    if (Number.isNaN(qtyNum) || (mode === 'adjust' ? qtyNum < 0 : qtyNum <= 0)) {
      return toast.error(mode === 'adjust' ? 'Adjusted quantity cannot be negative.' : 'Quantity must be greater than zero.');
    }
    if (mode === 'out' && selectedProduct && qtyNum > selectedProduct.quantity) {
      return toast.error(`Cannot remove ${qtyNum}. Only ${selectedProduct.quantity} ${selectedProduct.unit} available.`);
    }

    setSubmitting(true);
    try {
      let endpoint = '/stock/in';
      let payload = { productId, quantity: qtyNum, notes, referenceId };
      if (mode === 'out') {
        endpoint = '/stock/out';
      } else if (mode === 'adjust') {
        endpoint = '/stock/adjust';
        payload = { productId, newQuantity: qtyNum, notes };
      }

      const res = await api.post(endpoint, payload);
      toast.success(res.data.message);
      setQuantity('');
      setNotes('');
      setReferenceId('');
      await refreshAll();
      notifyInventoryChanged();
    } catch (err) {
      toast.error(err.friendlyMessage || 'Stock update failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const totalAlerts = (alerts.lowStock?.length || 0) + (alerts.outOfStock?.length || 0);

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          { id: 'operations', label: 'Stock Operations', icon: SlidersHorizontal },
          { id: 'history', label: 'Movement History', icon: History },
          { id: 'alerts', label: `Alerts (${totalAlerts})`, icon: AlertTriangle },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => handleTabChange(t.id)}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border transition-all ${
              tab === t.id
                ? 'bg-cyan-400 text-navy-950 border-cyan-300 shadow-glow-cyan'
                : 'bg-white dark:bg-navy-850 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-navy-700 hover:border-cyan-400/40'
            }`}
          >
            <t.icon className="w-4 h-4" />
            {t.label}
          </button>
        ))}
      </div>

      {loading && products.length === 0 ? (
        <LoadingSpinner label="Loading stock control center..." />
      ) : tab === 'operations' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Operation Form */}
          <div className="energy-card p-6 lg:col-span-7">
            <div className="grid grid-cols-3 gap-2 mb-6">
              {[
                { id: 'in', label: 'Stock In', icon: ArrowDownLeft, active: 'border-emerald-400 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' },
                { id: 'out', label: 'Stock Out', icon: ArrowUpRight, active: 'border-amber-400 bg-amber-500/15 text-amber-700 dark:text-amber-300' },
                { id: 'adjust', label: 'Adjustment', icon: SlidersHorizontal, active: 'border-violet-400 bg-violet-500/15 text-violet-700 dark:text-violet-300' },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMode(m.id)}
                  className={`flex flex-col sm:flex-row items-center justify-center gap-2 py-3 px-3 rounded-xl border text-xs sm:text-sm font-semibold transition-all ${
                    mode === m.id
                      ? m.active
                      : 'border-slate-200 dark:border-navy-700 text-slate-500 hover:border-slate-400'
                  }`}
                >
                  <m.icon className="w-4 h-4" />
                  {m.label}
                </button>
              ))}
            </div>

            {!canManage ? (
              <p className="text-sm text-amber-500">Your account has read-only access to stock operations.</p>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="field-label">Select Product *</label>
                  <select
                    value={productId}
                    onChange={(e) => setProductId(e.target.value)}
                    className="field-input"
                    required
                  >
                    <option value="">Choose an electrical product...</option>
                    {products.map((p) => (
                      <option key={p._id} value={p._id}>
                        [{p.sku}] {p.name} — Avail: {p.quantity} {p.unit}
                      </option>
                    ))}
                  </select>
                </div>

                {selectedProduct && (
                  <div className="rounded-xl p-4 bg-slate-50 dark:bg-navy-900 border border-cyan-400/20 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <p className="text-xs font-mono text-cyan-600 dark:text-cyan-400">{selectedProduct.sku}</p>
                      <p className="font-semibold text-sm text-slate-900 dark:text-white">{selectedProduct.name}</p>
                      <p className="text-xs text-slate-500">{selectedProduct.brand} &bull; Min Level: {selectedProduct.minStockLevel} {selectedProduct.unit}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[11px] uppercase text-slate-500">Current Stock</p>
                      <p className="font-display font-bold text-2xl text-slate-900 dark:text-white">
                        {selectedProduct.quantity} <span className="text-xs font-normal text-slate-400">{selectedProduct.unit}</span>
                      </p>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="field-label">
                      {mode === 'in'
                        ? 'Quantity to Add *'
                        : mode === 'out'
                        ? 'Quantity to Remove *'
                        : 'New Exact Stock Count *'}
                    </label>
                    <input
                      type="number"
                      step="any"
                      min={mode === 'adjust' ? '0' : '0.01'}
                      value={quantity}
                      onChange={(e) => setQuantity(e.target.value)}
                      placeholder="0"
                      className="field-input font-display font-bold text-base"
                      required
                    />
                    {selectedProduct && quantity !== '' && !Number.isNaN(Number(quantity)) && (
                      <p className="text-xs mt-1.5 font-medium text-cyan-600 dark:text-cyan-400">
                        Resulting Stock:{' '}
                        {mode === 'in'
                          ? selectedProduct.quantity + Number(quantity)
                          : mode === 'out'
                          ? selectedProduct.quantity - Number(quantity)
                          : Number(quantity)}{' '}
                        {selectedProduct.unit}
                      </p>
                    )}
                  </div>
                  {mode !== 'adjust' && (
                    <div>
                      <label className="field-label">Reference / Bill # (Optional)</label>
                      <input
                        type="text"
                        value={referenceId}
                        onChange={(e) => setReferenceId(e.target.value)}
                        placeholder="e.g. PO-1024 or DMG-02"
                        className="field-input font-mono"
                      />
                    </div>
                  )}
                </div>

                <div>
                  <label className="field-label">Notes / Reason</label>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder={
                      mode === 'in'
                        ? 'Received from supplier, new shipment...'
                        : mode === 'out'
                        ? 'Damaged, showroom demo, internal usage...'
                        : 'Physical stock count audit correction...'
                    }
                    className="field-input"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className={mode === 'out' ? 'btn-amber w-full' : 'btn-primary w-full'}
                >
                  {submitting
                    ? 'Updating Stock...'
                    : mode === 'in'
                    ? 'Confirm Stock In'
                    : mode === 'out'
                    ? 'Confirm Stock Out'
                    : 'Save Stock Adjustment'}
                </button>
              </form>
            )}
          </div>

          {/* Live Recent Movements Side Panel */}
          <div className="energy-card lg:col-span-5 overflow-hidden flex flex-col">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-navy-700 flex items-center justify-between">
              <h3 className="font-display font-bold text-sm">Latest Movements</h3>
              <button
                onClick={() => handleTabChange('history')}
                className="text-xs font-semibold text-cyan-600 dark:text-cyan-400 hover:underline"
              >
                Full Audit Log
              </button>
            </div>
            <div className="divide-y divide-slate-200/70 dark:divide-navy-700/60 overflow-y-auto max-h-[460px]">
              {history.slice(0, 10).map((m) => (
                <div key={m._id} className="px-5 py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                      {m.productSnapshot?.name}
                    </p>
                    <div className="flex items-center gap-2 mt-1">
                      <StatusBadge status={m.movementType} />
                      <span className="text-[11px] text-slate-500">{formatDateTime(m.movementDate)}</span>
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="text-sm font-display font-bold">
                      {m.addedQuantity > 0 && <span className="text-emerald-500">+{m.addedQuantity}</span>}
                      {m.removedQuantity > 0 && <span className="text-rose-500">-{m.removedQuantity}</span>}
                    </p>
                    <p className="text-[10px] text-slate-500">
                      {m.previousQuantity} → {m.newQuantity} {m.productSnapshot?.unit}
                    </p>
                  </div>
                </div>
              ))}
              {history.length === 0 && (
                <EmptyState title="No movements yet" description="Stock changes will appear here." />
              )}
            </div>
          </div>
        </div>
      ) : tab === 'history' ? (
        <div className="space-y-4">
          <div className="energy-card p-4 flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[220px] max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
                placeholder="Search SKU, product, reference, notes..."
                className="field-input pl-10"
              />
            </div>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="field-input w-auto min-w-[160px]"
            >
              <option value="all">All Movements</option>
              <option value="stock_in">Stock In</option>
              <option value="stock_out">Stock Out</option>
              <option value="adjustment">Adjustment</option>
              <option value="sale">Sales</option>
              <option value="purchase">Purchases</option>
              <option value="initial">Opening Stock</option>
            </select>
            <button onClick={loadHistory} className="btn-secondary">
              Filter
            </button>
          </div>

          <div className="energy-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-navy-700 bg-slate-50/80 dark:bg-navy-900/60 text-left text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="py-3 px-4">Product</th>
                    <th className="py-3 px-3">Type</th>
                    <th className="py-3 px-3 text-right">Prev Qty</th>
                    <th className="py-3 px-3 text-right">Added</th>
                    <th className="py-3 px-3 text-right">Removed</th>
                    <th className="py-3 px-3 text-right">New Qty</th>
                    <th className="py-3 px-3">Date & Time</th>
                    <th className="py-3 px-4">Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/70 dark:divide-navy-700/60">
                  {history.map((m) => (
                    <tr key={m._id} className="hover:bg-slate-50 dark:hover:bg-navy-800/40">
                      <td className="py-3 px-4">
                        <p className="font-semibold text-slate-900 dark:text-white">{m.productSnapshot?.name}</p>
                        <p className="text-[11px] font-mono text-cyan-600 dark:text-cyan-400">{m.productSnapshot?.sku}</p>
                      </td>
                      <td className="py-3 px-3"><StatusBadge status={m.movementType} /></td>
                      <td className="py-3 px-3 text-right font-mono">{m.previousQuantity}</td>
                      <td className="py-3 px-3 text-right font-mono text-emerald-500 font-semibold">
                        {m.addedQuantity > 0 ? `+${m.addedQuantity}` : '-'}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-rose-500 font-semibold">
                        {m.removedQuantity > 0 ? `-${m.removedQuantity}` : '-'}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-bold">
                        {m.newQuantity} {m.productSnapshot?.unit}
                      </td>
                      <td className="py-3 px-3 text-xs whitespace-nowrap">{formatDateTime(m.movementDate)}</td>
                      <td className="py-3 px-4 text-xs text-slate-500 max-w-[240px] truncate" title={m.notes}>
                        {m.notes || '-'}
                        {m.performedBy?.name ? ` • by ${m.performedBy.name}` : ''}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {history.length === 0 && (
              <EmptyState title="No movement records" description="No stock movements match your filters." />
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Out of Stock */}
          <div className="energy-card overflow-hidden">
            <div className="px-5 py-4 border-b border-rose-500/20 bg-rose-500/5 flex items-center justify-between">
              <h3 className="font-display font-bold text-sm text-rose-600 dark:text-rose-400 flex items-center gap-2">
                <PackageX className="w-4 h-4" />
                Out of Stock ({alerts.outOfStock?.length || 0})
              </h3>
            </div>
            {(alerts.outOfStock || []).length === 0 ? (
              <EmptyState title="Zero out-of-stock items" description="Great job keeping shelves stocked!" />
            ) : (
              <div className="divide-y divide-slate-200/70 dark:divide-navy-700/60">
                {alerts.outOfStock.map((p) => (
                  <div key={p._id} className="p-4 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-sm text-slate-900 dark:text-white truncate">{p.name}</p>
                      <p className="text-xs text-slate-500 font-mono">{p.sku} &bull; Min: {p.minStockLevel} {p.unit}</p>
                    </div>
                    {canManage && (
                      <button onClick={() => quickRestock(p)} className="btn-primary py-1.5 px-3 text-xs flex-shrink-0">
                        Restock
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Low Stock */}
          <div className="energy-card overflow-hidden">
            <div className="px-5 py-4 border-b border-amber-500/20 bg-amber-500/5 flex items-center justify-between">
              <h3 className="font-display font-bold text-sm text-amber-600 dark:text-amber-400 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4" />
                Low Stock ({alerts.lowStock?.length || 0})
              </h3>
            </div>
            {(alerts.lowStock || []).length === 0 ? (
              <EmptyState title="No low-stock warnings" description="All available products exceed their minimums." />
            ) : (
              <div className="divide-y divide-slate-200/70 dark:divide-navy-700/60">
                {alerts.lowStock.map((p) => (
                  <div key={p._id} className="p-4 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-sm text-slate-900 dark:text-white truncate">{p.name}</p>
                      <p className="text-xs text-slate-500 font-mono">
                        {p.sku} &bull; Avail: <span className="text-amber-500 font-bold">{p.quantity}</span> / Min: {p.minStockLevel} {p.unit}
                      </p>
                    </div>
                    {canManage && (
                      <button onClick={() => quickRestock(p)} className="btn-amber py-1.5 px-3 text-xs flex-shrink-0">
                        Stock In
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default StockPage;

