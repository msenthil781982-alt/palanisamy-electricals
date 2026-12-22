import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Search, Edit3, Trash2, Truck, Phone, Mail, MapPin, Eye } from 'lucide-react';
import api, { formatINR, formatDate } from '../services/api';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import { useToast } from '../hooks/useToast';
import { useAuth } from '../hooks/useAuth';

const EMPTY_FORM = {
  name: '',
  companyName: '',
  phone: '',
  email: '',
  address: '',
  gstNumber: '',
  notes: '',
};

export function SuppliersPage() {
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [detailSupplier, setDetailSupplier] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const toast = useToast();
  const { can } = useAuth();
  const canEdit = can('canManageSuppliers');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const q = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : '';
      const res = await api.get(`/suppliers${q}`);
      setSuppliers(res.data.data || []);
    } catch (err) {
      toast.error(err.friendlyMessage);
    } finally {
      setLoading(false);
    }
  }, [search, toast]);

  useEffect(() => {
    const t = setTimeout(load, 200);
    return () => clearTimeout(t);
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (sup) => {
    setEditing(sup);
    setForm({
      name: sup.name || '',
      companyName: sup.companyName || '',
      phone: sup.phone || '',
      email: sup.email || '',
      address: sup.address || '',
      gstNumber: sup.gstNumber || '',
      notes: sup.notes || '',
    });
    setModalOpen(true);
  };

  const openDetails = async (sup) => {
    setDetailSupplier(sup);
    setDetailLoading(true);
    try {
      const res = await api.get(`/suppliers/${sup._id}`);
      setDetailSupplier(res.data.data);
    } catch (err) {
      toast.error(err.friendlyMessage);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.phone.trim()) {
      return toast.error('Supplier name and phone number are required.');
    }
    setSaving(true);
    try {
      if (editing) {
        await api.put(`/suppliers/${editing._id}`, form);
        toast.success('Supplier updated.');
      } else {
        await api.post('/suppliers', form);
        toast.success('Supplier added.');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      toast.error(err.friendlyMessage);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/suppliers/${deleteTarget._id}`);
      toast.success(`Supplier "${deleteTarget.name}" deleted.`);
      setDeleteTarget(null);
      load();
    } catch (err) {
      toast.error(err.friendlyMessage);
    } finally {
      setDeleting(false);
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
            placeholder="Search supplier name, company, phone..."
            className="field-input pl-10"
          />
        </div>
        {canEdit && (
          <button onClick={openCreate} className="btn-primary">
            <Plus className="w-4 h-4" /> Add Supplier
          </button>
        )}
      </div>

      {loading ? (
        <LoadingSpinner label="Loading suppliers..." />
      ) : suppliers.length === 0 ? (
        <div className="energy-card">
          <EmptyState
            icon={Truck}
            title="No suppliers yet"
            description="Add your electrical distributors and wholesale partners."
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {suppliers.map((sup) => (
            <div key={sup._id} className="energy-card energy-card-hover p-5 flex flex-col">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="font-display font-bold text-base text-slate-900 dark:text-white truncate">
                    {sup.companyName || sup.name}
                  </h3>
                  <p className="text-xs font-medium text-cyan-600 dark:text-cyan-400 mt-0.5">
                    Contact: {sup.name}
                  </p>
                </div>
                <div className="flex items-center gap-1 flex-shrink-0">
                  <button
                    onClick={() => openDetails(sup)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-cyan-500 hover:bg-cyan-500/10"
                    title="View purchase history"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                  {canEdit && (
                    <>
                      <button
                        onClick={() => openEdit(sup)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-amber-500 hover:bg-amber-500/10"
                        title="Edit"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setDeleteTarget(sup)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10"
                        title="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </>
                  )}
                </div>
              </div>

              <div className="mt-4 space-y-1.5 text-xs text-slate-600 dark:text-slate-300 flex-1">
                <p className="flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5 text-cyan-500 flex-shrink-0" />
                  {sup.phone}
                </p>
                {sup.email && (
                  <p className="flex items-center gap-2 truncate">
                    <Mail className="w-3.5 h-3.5 text-violet-400 flex-shrink-0" />
                    {sup.email}
                  </p>
                )}
                {sup.address && (
                  <p className="flex items-start gap-2">
                    <MapPin className="w-3.5 h-3.5 text-amber-400 flex-shrink-0 mt-0.5" />
                    <span className="line-clamp-2">{sup.address}</span>
                  </p>
                )}
              </div>

              <div className="mt-4 pt-3 border-t border-slate-200 dark:border-navy-700/70 grid grid-cols-3 gap-2 text-center">
                <div>
                  <p className="font-display font-bold text-sm text-slate-900 dark:text-white">
                    {sup.productsSupplied?.length || 0}
                  </p>
                  <p className="text-[10px] text-slate-500 uppercase">Products</p>
                </div>
                <div>
                  <p className="font-display font-bold text-sm text-slate-900 dark:text-white">
                    {sup.purchaseCount || 0}
                  </p>
                  <p className="text-[10px] text-slate-500 uppercase">Orders</p>
                </div>
                <div>
                  <p className="font-display font-bold text-sm text-cyan-600 dark:text-cyan-400 truncate">
                    {formatINR(sup.totalSpent || 0)}
                  </p>
                  <p className="text-[10px] text-slate-500 uppercase">Purchased</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add/Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Supplier' : 'Add New Supplier'}
        size="md"
        footer={
          <>
            <button onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" form="sup-form" className="btn-primary" disabled={saving}>
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Add Supplier'}
            </button>
          </>
        }
      >
        <form id="sup-form" onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="field-label">Contact Person Name *</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="field-input"
                required
              />
            </div>
            <div>
              <label className="field-label">Company / Agency Name</label>
              <input
                type="text"
                value={form.companyName}
                onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                className="field-input"
              />
            </div>
            <div>
              <label className="field-label">Phone Number *</label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="field-input"
                required
              />
            </div>
            <div>
              <label className="field-label">Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="field-input"
              />
            </div>
          </div>
          <div>
            <label className="field-label">GST Number</label>
            <input
              type="text"
              value={form.gstNumber}
              onChange={(e) => setForm({ ...form, gstNumber: e.target.value.toUpperCase() })}
              className="field-input font-mono uppercase"
            />
          </div>
          <div>
            <label className="field-label">Address</label>
            <textarea
              rows={2}
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="field-input"
            />
          </div>
          <div>
            <label className="field-label">Notes</label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="field-input"
            />
          </div>
        </form>
      </Modal>

      {/* Supplier Detail & Purchase History Modal */}
      <Modal
        open={Boolean(detailSupplier)}
        onClose={() => setDetailSupplier(null)}
        title={detailSupplier?.companyName || detailSupplier?.name || 'Supplier'}
        subtitle={detailSupplier ? `${detailSupplier.phone} • ${detailSupplier.address || 'No address'}` : ''}
        size="lg"
      >
        {detailSupplier && (
          <div className="space-y-5">
            <div>
              <h4 className="font-display font-bold text-sm mb-2">
                Products Supplied ({detailSupplier.productsSupplied?.length || 0})
              </h4>
              {(detailSupplier.productsSupplied || []).length === 0 ? (
                <p className="text-xs text-slate-500">No linked products yet.</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {detailSupplier.productsSupplied.map((p) => (
                    <span
                      key={p._id}
                      className="px-2.5 py-1 rounded-lg text-xs bg-cyan-500/10 border border-cyan-500/20 text-slate-800 dark:text-slate-200"
                    >
                      <span className="font-mono text-cyan-600 dark:text-cyan-400 mr-1.5">{p.sku}</span>
                      {p.name}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h4 className="font-display font-bold text-sm mb-2">Purchase History</h4>
              {detailLoading ? (
                <LoadingSpinner label="Loading purchase history..." />
              ) : (detailSupplier.purchaseHistory || []).length === 0 ? (
                <p className="text-xs text-slate-500">No purchase orders recorded for this supplier.</p>
              ) : (
                <div className="rounded-xl border border-slate-200 dark:border-navy-700 overflow-hidden">
                  <table className="w-full text-xs">
                    <thead className="bg-slate-50 dark:bg-navy-900 uppercase text-slate-500">
                      <tr>
                        <th className="py-2.5 px-3 text-left">PO #</th>
                        <th className="py-2.5 px-3 text-left">Date</th>
                        <th className="py-2.5 px-3 text-left">Ref</th>
                        <th className="py-2.5 px-3 text-left">Status</th>
                        <th className="py-2.5 px-3 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200/70 dark:divide-navy-700/60">
                      {detailSupplier.purchaseHistory.map((po) => (
                        <tr key={po._id}>
                          <td className="py-2.5 px-3 font-mono font-semibold text-cyan-600 dark:text-cyan-400">
                            {po.purchaseNumber}
                          </td>
                          <td className="py-2.5 px-3">{formatDate(po.purchaseDate)}</td>
                          <td className="py-2.5 px-3">{po.invoiceRef || '-'}</td>
                          <td className="py-2.5 px-3"><StatusBadge status={po.paymentStatus} /></td>
                          <td className="py-2.5 px-3 text-right font-bold">{formatINR(po.totalAmount)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete Supplier?"
        message={`Delete "${deleteTarget?.companyName || deleteTarget?.name}"? Existing purchase records remain intact via saved snapshots.`}
      />
    </div>
  );
}

export default SuppliersPage;

