import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Trash2, ClipboardList, Search } from 'lucide-react';
import api, { formatINR, formatDate } from '../services/api';
import Modal from '../components/Modal';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import { useToast } from '../hooks/useToast';
import { useAuth } from '../hooks/useAuth';

const notifyInventoryChanged = () => window.dispatchEvent(new Event('pe:inventory-changed'));

export function PurchasesPage() {
  const [purchases, setPurchases] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [supplierId, setSupplierId] = useState('');
  const [invoiceRef, setInvoiceRef] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('paid');
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState([{ productId: '', quantity: '10', unitCost: '' }]);
  const [saving, setSaving] = useState(false);

  const toast = useToast();
  const { can } = useAuth();
  const canCreate = can('canManageStock');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const q = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : '';
      const [purRes, supRes, prodRes] = await Promise.all([
        api.get(`/purchases${q}`),
        api.get('/suppliers'),
        api.get('/products?limit=200&sortBy=name&order=asc'),
      ]);
      setPurchases(purRes.data.data || []);
      setSuppliers(supRes.data.data || []);
      setProducts(prodRes.data.data || []);
    } catch (err) {
      toast.error(err.friendlyMessage);
    } finally {
      setLoading(false);
    }
  }, [search, toast]);

  useEffect(() => {
    const t = setTimeout(loadData, 200);
    return () => clearTimeout(t);
  }, [loadData]);

  const openModal = () => {
    setSupplierId(suppliers[0]?._id || '');
    setInvoiceRef('');
    setPaymentStatus('paid');
    setNotes('');
    setItems([{ productId: products[0]?._id || '', quantity: '10', unitCost: String(products[0]?.purchasePrice || 0) }]);
    setModalOpen(true);
  };

  const updateItem = (idx, key, val) => {
    setItems((prev) =>
      prev.map((row, i) => {
        if (i !== idx) return row;
        const next = { ...row, [key]: val };
        if (key === 'productId') {
          const prod = products.find((p) => p._id === val);
          if (prod) next.unitCost = String(prod.purchasePrice);
        }
        return next;
      })
    );
  };

  const totalCost = items.reduce((sum, i) => sum + (Number(i.quantity) || 0) * (Number(i.unitCost) || 0), 0);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!supplierId) return toast.error('Please select a supplier.');
    const validItems = items.filter((i) => i.productId && Number(i.quantity) > 0);
    if (validItems.length === 0) return toast.error('Add at least one valid product line.');

    setSaving(true);
    try {
      const res = await api.post('/purchases', {
        supplierId,
        invoiceRef,
        paymentStatus,
        notes,
        items: validItems.map((i) => ({
          productId: i.productId,
          quantity: Number(i.quantity),
          unitCost: Number(i.unitCost) || 0,
        })),
      });
      toast.success(res.data.message);
      setModalOpen(false);
      await loadData();
      notifyInventoryChanged();
    } catch (err) {
      toast.error(err.friendlyMessage);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="energy-card p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search purchase #, invoice ref, supplier..."
            className="field-input pl-10"
          />
        </div>
        {canCreate && (
          <button onClick={openModal} className="btn-primary">
            <Plus className="w-4 h-4" /> Record Purchase
          </button>
        )}
      </div>

      {loading ? (
        <LoadingSpinner label="Loading purchase orders..." />
      ) : purchases.length === 0 ? (
        <div className="energy-card">
          <EmptyState
            icon={ClipboardList}
            title="No purchases recorded"
            description="Record incoming supplier deliveries to automatically replenish stock levels."
          />
        </div>
      ) : (
        <div className="energy-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-navy-700 bg-slate-50/80 dark:bg-navy-900/60 text-left text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3.5 px-4">Purchase #</th>
                  <th className="py-3.5 px-3">Supplier</th>
                  <th className="py-3.5 px-3">Invoice Ref</th>
                  <th className="py-3.5 px-3">Items Received</th>
                  <th className="py-3.5 px-3">Status</th>
                  <th className="py-3.5 px-3 text-right">Total Cost</th>
                  <th className="py-3.5 px-4">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-navy-700/60">
                {purchases.map((po) => (
                  <tr key={po._id} className="hover:bg-slate-50 dark:hover:bg-navy-800/40">
                    <td className="py-3 px-4 font-mono text-xs font-semibold text-cyan-600 dark:text-cyan-400">
                      {po.purchaseNumber}
                    </td>
                    <td className="py-3 px-3">
                      <p className="font-semibold text-slate-900 dark:text-white">
                        {po.supplierSnapshot?.companyName || po.supplierSnapshot?.name}
                      </p>
                      <p className="text-[11px] text-slate-500">{po.supplierSnapshot?.phone}</p>
                    </td>
                    <td className="py-3 px-3 font-mono text-xs">{po.invoiceRef || '-'}</td>
                    <td className="py-3 px-3 text-xs">
                      <div className="space-y-0.5">
                        {po.items.map((item, i) => (
                          <p key={i} className="text-slate-600 dark:text-slate-300">
                            <span className="font-semibold">{item.quantity} {item.productSnapshot?.unit}</span> &times; {item.productSnapshot?.name}
                          </p>
                        ))}
                      </div>
                    </td>
                    <td className="py-3 px-3"><StatusBadge status={po.paymentStatus} /></td>
                    <td className="py-3 px-3 text-right font-display font-bold text-slate-900 dark:text-white">
                      {formatINR(po.totalAmount)}
                    </td>
                    <td className="py-3 px-4 text-xs whitespace-nowrap text-slate-500">
                      {formatDate(po.purchaseDate)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Record Supplier Purchase"
        subtitle="Automatically increases stock levels and logs Stock Movement entries."
        size="lg"
        footer={
          <>
            <button onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" form="pur-form" className="btn-primary" disabled={saving}>
              {saving ? 'Recording...' : `Record Purchase (${formatINR(totalCost)})`}
            </button>
          </>
        }
      >
        <form id="pur-form" onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="field-label">Supplier *</label>
              <select value={supplierId} onChange={(e) => setSupplierId(e.target.value)} className="field-input" required>
                <option value="">Select supplier</option>
                {suppliers.map((s) => (
                  <option key={s._id} value={s._id}>{s.companyName || s.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="field-label">Supplier Invoice Ref</label>
              <input
                type="text"
                value={invoiceRef}
                onChange={(e) => setInvoiceRef(e.target.value)}
                placeholder="e.g. HAV/2026/1204"
                className="field-input font-mono"
              />
            </div>
            <div>
              <label className="field-label">Payment Status</label>
              <select value={paymentStatus} onChange={(e) => setPaymentStatus(e.target.value)} className="field-input">
                <option value="paid">Paid</option>
                <option value="pending">Pending</option>
                <option value="partial">Partial</option>
              </select>
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="field-label mb-0">Purchased Products *</label>
              <button
                type="button"
                onClick={() => setItems((prev) => [...prev, { productId: '', quantity: '1', unitCost: '0' }])}
                className="text-xs font-semibold text-cyan-600 dark:text-cyan-400 hover:underline"
              >
                + Add Line
              </button>
            </div>
            {items.map((row, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                <select
                  value={row.productId}
                  onChange={(e) => updateItem(idx, 'productId', e.target.value)}
                  className="field-input col-span-6 py-2 text-xs"
                  required
                >
                  <option value="">Select product...</option>
                  {products.map((p) => (
                    <option key={p._id} value={p._id}>[{p.sku}] {p.name}</option>
                  ))}
                </select>
                <input
                  type="number"
                  step="any"
                  min="0.01"
                  placeholder="Qty"
                  value={row.quantity}
                  onChange={(e) => updateItem(idx, 'quantity', e.target.value)}
                  className="field-input col-span-2 py-2 text-xs"
                  required
                />
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="Unit Cost"
                  value={row.unitCost}
                  onChange={(e) => updateItem(idx, 'unitCost', e.target.value)}
                  className="field-input col-span-3 py-2 text-xs"
                  required
                />
                <button
                  type="button"
                  disabled={items.length === 1}
                  onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                  className="col-span-1 flex justify-center text-slate-400 hover:text-rose-500 disabled:opacity-30"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          <div>
            <label className="field-label">Notes</label>
            <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} className="field-input" />
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default PurchasesPage;

