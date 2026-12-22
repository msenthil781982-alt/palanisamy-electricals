import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Edit3, Trash2, Shield } from 'lucide-react';
import api, { formatDateTime } from '../services/api';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import { useToast } from '../hooks/useToast';
import { useAuth } from '../hooks/useAuth';

const PERM_LABELS = [
  { key: 'canManageProducts', label: 'Manage Products' },
  { key: 'canManageCategories', label: 'Manage Categories' },
  { key: 'canManageStock', label: 'Manage Stock' },
  { key: 'canManageSales', label: 'Manage Sales & Billing' },
  { key: 'canManageSuppliers', label: 'Manage Suppliers' },
  { key: 'canViewReports', label: 'View Reports' },
];

const DEFAULT_STAFF_PERMS = {
  canManageProducts: true,
  canManageCategories: false,
  canManageStock: true,
  canManageSales: true,
  canManageSuppliers: false,
  canViewReports: true,
};

export function UsersPage() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    role: 'staff',
    isActive: true,
    permissions: DEFAULT_STAFF_PERMS,
  });

  const toast = useToast();
  const { user: currentUser } = useAuth();

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/users');
      setUsers(res.data.data || []);
    } catch (err) {
      toast.error(err.friendlyMessage);
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      name: '',
      email: '',
      phone: '',
      password: '',
      role: 'staff',
      isActive: true,
      permissions: { ...DEFAULT_STAFF_PERMS },
    });
    setModalOpen(true);
  };

  const openEdit = (u) => {
    setEditing(u);
    setForm({
      name: u.name,
      email: u.email,
      phone: u.phone || '',
      password: '',
      role: u.role,
      isActive: u.isActive,
      permissions: { ...DEFAULT_STAFF_PERMS, ...(u.permissions || {}) },
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || (!editing && (!form.email.trim() || form.password.length < 6))) {
      return toast.error('Name, valid email, and password (min 6 chars) are required.');
    }
    setSaving(true);
    try {
      if (editing) {
        const payload = {
          name: form.name,
          phone: form.phone,
          role: form.role,
          isActive: form.isActive,
          permissions: form.permissions,
          ...(form.password ? { password: form.password } : {}),
        };
        await api.put(`/users/${editing._id}`, payload);
        toast.success('User account updated.');
      } else {
        await api.post('/users', form);
        toast.success('Team member added.');
      }
      setModalOpen(false);
      loadUsers();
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
      await api.delete(`/users/${deleteTarget._id}`);
      toast.success('User removed.');
      setDeleteTarget(null);
      loadUsers();
    } catch (err) {
      toast.error(err.friendlyMessage);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="energy-card p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Shield className="w-5 h-5 text-amber-400" />
          <div>
            <h2 className="font-display font-bold text-sm">Role-Based Access Control</h2>
            <p className="text-xs text-slate-500">Admins have full access. Assign specific permissions to Staff accounts.</p>
          </div>
        </div>
        <button onClick={openCreate} className="btn-primary">
          <Plus className="w-4 h-4" /> Add Staff / Admin
        </button>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading team members..." />
      ) : (
        <div className="energy-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-navy-700 bg-slate-50/80 dark:bg-navy-900/60 text-left text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3.5 px-4">Name</th>
                  <th className="py-3.5 px-3">Email</th>
                  <th className="py-3.5 px-3">Role</th>
                  <th className="py-3.5 px-3">Status</th>
                  <th className="py-3.5 px-3">Last Login</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-navy-700/60">
                {users.map((u) => (
                  <tr key={u._id} className="hover:bg-slate-50 dark:hover:bg-navy-800/40">
                    <td className="py-3 px-4 font-semibold text-slate-900 dark:text-white">
                      {u.name}
                      {u._id === currentUser?._id && (
                        <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-500 font-bold">YOU</span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-xs font-mono text-slate-600 dark:text-slate-300">{u.email}</td>
                    <td className="py-3 px-3"><StatusBadge status={u.role} /></td>
                    <td className="py-3 px-3">
                      <StatusBadge status={u.isActive ? 'in_stock' : 'out_of_stock'} label={u.isActive ? 'Active' : 'Inactive'} />
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-500">{formatDateTime(u.lastLogin)}</td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button onClick={() => openEdit(u)} className="p-1.5 rounded-lg text-slate-400 hover:text-amber-500 hover:bg-amber-500/10">
                          <Edit3 className="w-4 h-4" />
                        </button>
                        {u._id !== currentUser?._id && (
                          <button onClick={() => setDeleteTarget(u)} className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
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
        title={editing ? `Edit User — ${editing.name}` : 'Create Team Account'}
        size="md"
        footer={
          <>
            <button onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" form="user-form" className="btn-primary" disabled={saving}>
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Account'}
            </button>
          </>
        }
      >
        <form id="user-form" onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="field-label">Full Name *</label>
              <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="field-input" required />
            </div>
            <div>
              <label className="field-label">Phone</label>
              <input type="text" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="field-input" />
            </div>
            <div>
              <label className="field-label">Email *</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="field-input"
                disabled={Boolean(editing)}
                required
              />
            </div>
            <div>
              <label className="field-label">{editing ? 'New Password (optional)' : 'Password *'}</label>
              <input
                type="password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder={editing ? 'Leave blank to keep' : 'Min 6 characters'}
                className="field-input"
                required={!editing}
              />
            </div>
            <div>
              <label className="field-label">Role</label>
              <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} className="field-input">
                <option value="staff">Staff</option>
                <option value="admin">Admin</option>
              </select>
            </div>
            <div className="flex items-end pb-2">
              <label className="inline-flex items-center gap-2 cursor-pointer text-sm font-medium">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                  className="rounded border-slate-400 text-cyan-500 focus:ring-cyan-400"
                />
                Account Active
              </label>
            </div>
          </div>

          {form.role === 'staff' && (
            <div className="pt-2 border-t border-slate-200 dark:border-navy-700">
              <p className="field-label mb-2">Staff Module Permissions</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {PERM_LABELS.map((p) => (
                  <label
                    key={p.key}
                    className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-50 dark:bg-navy-900 border border-slate-200 dark:border-navy-700 text-xs font-medium cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={Boolean(form.permissions?.[p.key])}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          permissions: { ...form.permissions, [p.key]: e.target.checked },
                        })
                      }
                      className="rounded text-cyan-500"
                    />
                    {p.label}
                  </label>
                ))}
              </div>
            </div>
          )}
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete User?"
        message={`Permanently delete account for "${deleteTarget?.name}" (${deleteTarget?.email})?`}
      />
    </div>
  );
}

export default UsersPage;

