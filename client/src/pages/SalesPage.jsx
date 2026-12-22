import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Plus,
  ShoppingCart,
  Trash2,
  Printer,
  Search,
  Receipt,
  CheckCircle2,
  Minus,
} from 'lucide-react';
import api, { formatINR, formatDateTime } from '../services/api';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import InvoicePrint from '../components/InvoicePrint';
import { useToast } from '../hooks/useToast';
import { useAuth } from '../hooks/useAuth';

const notifyInventoryChanged = () => window.dispatchEvent(new Event('pe:inventory-changed'));

export function SalesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [view, setView] = useState(searchParams.get('new') === '1' ? 'new' : 'history');

  const [products, setProducts] = useState([]);
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [productQuery, setProductQuery] = useState('');
  const [selectedInvoice, setSelectedInvoice] = useState(null);

  // POS Cart state
  const [cart, setCart] = useState([]);
  const [customerName, setCustomerName] = useState('Walk-in Customer');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [discountType, setDiscountType] = useState('fixed');
  const [discountValue, setDiscountValue] = useState('0');
  const [taxPercent, setTaxPercent] = useState('0');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [paymentStatus, setPaymentStatus] = useState('paid');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const toast = useToast();
  const { can } = useAuth();
  const canCreate = can('canManageSales');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [prodRes, saleRes] = await Promise.all([
        api.get('/products?limit=200&sortBy=name&order=asc'),
        api.get(`/sales?limit=100${search.trim() ? `&search=${encodeURIComponent(search.trim())}` : ''}`),
      ]);
      setProducts(prodRes.data.data || []);
      setSales(saleRes.data.data || []);
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to load sales data.');
    } finally {
      setLoading(false);
    }
  }, [search, toast]);

  useEffect(() => {
    const t = setTimeout(loadData, 200);
    return () => clearTimeout(t);
  }, [loadData]);

  useEffect(() => {
    if (searchParams.get('new') === '1' && canCreate) {
      setView('new');
      searchParams.delete('new');
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams, setSearchParams, canCreate]);

  const filteredProducts = useMemo(() => {
    const q = productQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q)
      );
    });
  }, [products, productQuery]);

  const addToCart = (product) => {
    if (product.quantity <= 0) {
      return toast.warning(`"${product.name}" is out of stock.`);
    }
    setCart((prev) => {
      const idx = prev.findIndex((i) => i.productId === product._id);
      if (idx >= 0) {
        const current = prev[idx];
        if (current.quantity + 1 > product.quantity) {
          toast.warning(`Only ${product.quantity} ${product.unit} available.`);
          return prev;
        }
        const next = [...prev];
        next[idx] = { ...current, quantity: current.quantity + 1 };
        return next;
      }
      return [
        ...prev,
        {
          productId: product._id,
          name: product.name,
          sku: product.sku,
          unit: product.unit,
          maxStock: product.quantity,
          unitPrice: product.sellingPrice,
          quantity: 1,
        },
      ];
    });
  };

  const updateCartQty = (productId, nextQty) => {
    const num = Number(nextQty);
    if (Number.isNaN(num)) return;
    setCart((prev) =>
      prev.map((item) => {
        if (item.productId !== productId) return item;
        const clamped = Math.max(0.01, Math.min(num, item.maxStock));
        if (num > item.maxStock) {
          toast.warning(`Max available stock for ${item.sku} is ${item.maxStock}.`);
        }
        return { ...item, quantity: clamped };
      })
    );
  };

  const updateCartPrice = (productId, nextPrice) => {
    const num = Number(nextPrice);
    if (Number.isNaN(num) || num < 0) return;
    setCart((prev) =>
      prev.map((item) => (item.productId === productId ? { ...item, unitPrice: num } : item))
    );
  };

  const removeFromCart = (productId) => {
    setCart((prev) => prev.filter((item) => item.productId !== productId));
  };

  const totals = useMemo(() => {
    const subtotal = cart.reduce((sum, i) => sum + i.quantity * i.unitPrice, 0);
    const dv = Math.max(Number(discountValue) || 0, 0);
    const discountAmount = Math.min(
      discountType === 'percent' ? (subtotal * Math.min(dv, 100)) / 100 : dv,
      subtotal
    );
    const taxable = Math.max(subtotal - discountAmount, 0);
    const tp = Math.min(Math.max(Number(taxPercent) || 0, 0), 100);
    const taxAmount = (taxable * tp) / 100;
    const grandTotal = taxable + taxAmount;
    return {
      subtotal: Math.round(subtotal * 100) / 100,
      discountAmount: Math.round(discountAmount * 100) / 100,
      taxAmount: Math.round(taxAmount * 100) / 100,
      grandTotal: Math.round(grandTotal * 100) / 100,
    };
  }, [cart, discountType, discountValue, taxPercent]);

  const handleCheckout = async (e) => {
    e.preventDefault();
    if (cart.length === 0) return toast.error('Add at least one product to the sale.');

    setSubmitting(true);
    try {
      const payload = {
        customerName: customerName.trim() || 'Walk-in Customer',
        customerPhone: customerPhone.trim(),
        customerAddress: customerAddress.trim(),
        discountType,
        discountValue: Number(discountValue) || 0,
        taxPercent: Number(taxPercent) || 0,
        paymentMethod,
        paymentStatus,
        notes: notes.trim(),
        items: cart.map((i) => ({
          productId: i.productId,
          quantity: i.quantity,
          unitPrice: i.unitPrice,
        })),
      };

      const res = await api.post('/sales', payload);
      toast.success(res.data.message);
      setSelectedInvoice(res.data.data);
      setCart([]);
      setCustomerName('Walk-in Customer');
      setCustomerPhone('');
      setCustomerAddress('');
      setDiscountValue('0');
      setTaxPercent('0');
      setNotes('');
      await loadData();
      notifyInventoryChanged();
    } catch (err) {
      toast.error(err.friendlyMessage || 'Could not complete sale.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setView('history')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border transition-all ${
              view === 'history'
                ? 'bg-cyan-400 text-navy-950 border-cyan-300 shadow-glow-cyan'
                : 'bg-white dark:bg-navy-850 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-navy-700'
            }`}
          >
            <Receipt className="w-4 h-4" /> Previous Sales
          </button>
          {canCreate && (
            <button
              onClick={() => setView('new')}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border transition-all ${
                view === 'new'
                  ? 'bg-amber-400 text-navy-950 border-amber-300 shadow-glow-amber'
                  : 'bg-white dark:bg-navy-850 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-navy-700'
              }`}
            >
              <Plus className="w-4 h-4" /> New Sale / POS
            </button>
          )}
        </div>
      </div>

      {view === 'new' && canCreate ? (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          {/* Product Picker */}
          <div className="energy-card p-5 xl:col-span-6 flex flex-col max-h-[780px]">
            <h3 className="font-display font-bold text-base mb-3">Select Electrical Products</h3>
            <div className="relative mb-3">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={productQuery}
                onChange={(e) => setProductQuery(e.target.value)}
                placeholder="Search SKU, product name, brand..."
                className="field-input pl-10"
              />
            </div>

            <div className="overflow-y-auto flex-1 space-y-2 pr-1">
              {filteredProducts.map((p) => {
                const disabled = p.quantity <= 0;
                return (
                  <button
                    key={p._id}
                    type="button"
                    disabled={disabled}
                    onClick={() => addToCart(p)}
                    className={`w-full flex items-center justify-between gap-3 p-3 rounded-xl border text-left transition-all ${
                      disabled
                        ? 'opacity-50 cursor-not-allowed border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-900/50'
                        : 'border-slate-200 dark:border-navy-700 hover:border-cyan-400/60 hover:bg-cyan-500/5'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-sm text-slate-900 dark:text-white truncate">{p.name}</p>
                      <p className="text-[11px] font-mono text-slate-500">
                        {p.sku} &bull; {p.brand} &bull; Stock:{' '}
                        <span className={p.quantity <= p.minStockLevel ? 'text-amber-500 font-bold' : 'text-emerald-500 font-semibold'}>
                          {p.quantity} {p.unit}
                        </span>
                      </p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="font-display font-bold text-sm text-cyan-600 dark:text-cyan-400">
                        {formatINR(p.sellingPrice)}
                      </p>
                      <span className="text-[10px] font-semibold text-slate-400">
                        {disabled ? 'OUT' : '+ Add'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Cart & Checkout */}
          <form onSubmit={handleCheckout} className="energy-card p-5 xl:col-span-6 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-base flex items-center gap-2">
                <ShoppingCart className="w-4 h-4 text-cyan-400" />
                Current Bill ({cart.length} item{cart.length === 1 ? '' : 's'})
              </h3>
              {cart.length > 0 && (
                <button
                  type="button"
                  onClick={() => setCart([])}
                  className="text-xs text-rose-500 hover:underline font-medium"
                >
                  Clear Cart
                </button>
              )}
            </div>

            {/* Cart Items */}
            <div className="rounded-xl border border-slate-200 dark:border-navy-700 overflow-hidden max-h-[260px] overflow-y-auto">
              {cart.length === 0 ? (
                <div className="py-10 text-center text-sm text-slate-500">
                  Click products on the left to add them to this invoice.
                </div>
              ) : (
                <div className="divide-y divide-slate-200/70 dark:divide-navy-700/60">
                  {cart.map((item) => (
                    <div key={item.productId} className="p-3 flex flex-wrap items-center justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">{item.name}</p>
                        <p className="text-[10px] font-mono text-slate-500">{item.sku} • max {item.maxStock}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="flex items-center border border-slate-300 dark:border-navy-600 rounded-lg overflow-hidden">
                          <button
                            type="button"
                            onClick={() => updateCartQty(item.productId, item.quantity - 1)}
                            className="p-1.5 hover:bg-slate-100 dark:hover:bg-navy-700"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <input
                            type="number"
                            step="any"
                            min="0.01"
                            max={item.maxStock}
                            value={item.quantity}
                            onChange={(e) => updateCartQty(item.productId, e.target.value)}
                            className="w-12 text-center text-xs font-bold bg-transparent focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => updateCartQty(item.productId, item.quantity + 1)}
                            className="p-1.5 hover:bg-slate-100 dark:hover:bg-navy-700"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={item.unitPrice}
                          onChange={(e) => updateCartPrice(item.productId, e.target.value)}
                          className="w-20 field-input py-1 px-2 text-xs text-right"
                          title="Unit price"
                        />
                        <span className="w-20 text-right font-display font-bold text-xs">
                          {formatINR(item.quantity * item.unitPrice)}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.productId)}
                          className="text-slate-400 hover:text-rose-500"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Customer Info */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="field-label">Customer Name</label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="field-input py-2"
                />
              </div>
              <div>
                <label className="field-label">Phone Number</label>
                <input
                  type="text"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="+91 ..."
                  className="field-input py-2"
                />
              </div>
              <div>
                <label className="field-label">Payment Method</label>
                <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} className="field-input py-2">
                  <option value="cash">Cash</option>
                  <option value="upi">UPI / QR</option>
                  <option value="card">Card</option>
                  <option value="bank_transfer">Bank Transfer</option>
                  <option value="credit">Credit</option>
                </select>
              </div>
              <div>
                <label className="field-label">Payment Status</label>
                <select value={paymentStatus} onChange={(e) => setPaymentStatus(e.target.value)} className="field-input py-2">
                  <option value="paid">Paid</option>
                  <option value="pending">Pending</option>
                  <option value="partial">Partial</option>
                </select>
              </div>
            </div>

            {/* Discount & Tax */}
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="field-label">Discount Type</label>
                <select value={discountType} onChange={(e) => setDiscountType(e.target.value)} className="field-input py-2">
                  <option value="fixed">Flat (₹)</option>
                  <option value="percent">Percent (%)</option>
                </select>
              </div>
              <div>
                <label className="field-label">Discount</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={discountValue}
                  onChange={(e) => setDiscountValue(e.target.value)}
                  className="field-input py-2"
                />
              </div>
              <div>
                <label className="field-label">Tax / GST (%)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  max="100"
                  value={taxPercent}
                  onChange={(e) => setTaxPercent(e.target.value)}
                  className="field-input py-2"
                />
              </div>
            </div>

            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional invoice notes..."
              className="field-input py-2"
            />

            {/* Totals Summary */}
            <div className="rounded-xl p-4 bg-slate-50 dark:bg-navy-900 border border-cyan-400/20 space-y-1.5 text-sm">
              <div className="flex justify-between text-slate-600 dark:text-slate-300">
                <span>Subtotal</span>
                <span>{formatINR(totals.subtotal)}</span>
              </div>
              {totals.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                  <span>Discount</span>
                  <span>- {formatINR(totals.discountAmount)}</span>
                </div>
              )}
              {totals.taxAmount > 0 && (
                <div className="flex justify-between text-slate-600 dark:text-slate-300">
                  <span>Tax ({taxPercent}%)</span>
                  <span>+ {formatINR(totals.taxAmount)}</span>
                </div>
              )}
              <div className="flex justify-between pt-2 border-t border-slate-200 dark:border-navy-700 font-display font-bold text-xl text-slate-900 dark:text-white">
                <span>Final Amount</span>
                <span className="text-cyan-600 dark:text-cyan-300">{formatINR(totals.grandTotal)}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || cart.length === 0}
              className="btn-primary w-full py-3"
            >
              <CheckCircle2 className="w-4 h-4" />
              {submitting ? 'Processing Sale & Updating Stock...' : 'Complete Sale & Generate Invoice'}
            </button>
          </form>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="energy-card p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[220px] max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search invoice #, customer, phone..."
                className="field-input pl-10"
              />
            </div>
            <p className="text-xs text-slate-500">{sales.length} invoice(s) found</p>
          </div>

          {loading ? (
            <LoadingSpinner label="Loading sales history..." />
          ) : sales.length === 0 ? (
            <div className="energy-card">
              <EmptyState
                icon={Receipt}
                title="No sales recorded yet"
                description="Create your first invoice to start tracking revenue and automatic stock deductions."
                action={
                  canCreate && (
                    <button onClick={() => setView('new')} className="btn-primary">
                      <Plus className="w-4 h-4" /> Create New Sale
                    </button>
                  )
                }
              />
            </div>
          ) : (
            <div className="energy-card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-navy-700 bg-slate-50/80 dark:bg-navy-900/60 text-left text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      <th className="py-3.5 px-4">Invoice #</th>
                      <th className="py-3.5 px-3">Customer</th>
                      <th className="py-3.5 px-3">Items</th>
                      <th className="py-3.5 px-3">Payment</th>
                      <th className="py-3.5 px-3 text-right">Discount</th>
                      <th className="py-3.5 px-3 text-right">Total</th>
                      <th className="py-3.5 px-3">Date</th>
                      <th className="py-3.5 px-4 text-right">Invoice</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/70 dark:divide-navy-700/60">
                    {sales.map((sale) => (
                      <tr key={sale._id} className="hover:bg-slate-50 dark:hover:bg-navy-800/40">
                        <td className="py-3 px-4 font-mono text-xs font-semibold text-cyan-600 dark:text-cyan-400">
                          {sale.invoiceNumber}
                        </td>
                        <td className="py-3 px-3">
                          <p className="font-semibold text-slate-900 dark:text-white">{sale.customerName}</p>
                          {sale.customerPhone && (
                            <p className="text-[11px] text-slate-500">{sale.customerPhone}</p>
                          )}
                        </td>
                        <td className="py-3 px-3 text-xs text-slate-600 dark:text-slate-300">
                          {sale.items?.length || 0} item(s)
                        </td>
                        <td className="py-3 px-3">
                          <div className="flex flex-col gap-1 items-start">
                            <StatusBadge status={sale.paymentStatus} />
                            <span className="text-[10px] uppercase text-slate-500">
                              {String(sale.paymentMethod).replace('_', ' ')}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-3 text-right text-xs text-emerald-500">
                          {sale.discountAmount > 0 ? `-${formatINR(sale.discountAmount)}` : '-'}
                        </td>
                        <td className="py-3 px-3 text-right font-display font-bold text-slate-900 dark:text-white">
                          {formatINR(sale.totalAmount)}
                        </td>
                        <td className="py-3 px-3 text-xs whitespace-nowrap text-slate-500">
                          {formatDateTime(sale.saleDate)}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            onClick={() => setSelectedInvoice(sale)}
                            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold bg-cyan-500/12 text-cyan-600 dark:text-cyan-300 hover:bg-cyan-500/25 border border-cyan-500/25"
                          >
                            <Printer className="w-3.5 h-3.5" /> View / Print
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {selectedInvoice && (
        <InvoicePrint sale={selectedInvoice} onClose={() => setSelectedInvoice(null)} />
      )}
    </div>
  );
}

export default SalesPage;

