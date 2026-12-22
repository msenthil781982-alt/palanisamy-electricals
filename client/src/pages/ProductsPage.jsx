import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Plus,
  Search,
  Edit3,
  Trash2,
  Eye,
  Package,
  LayoutGrid,
  List,
  Upload,
  X,
  ArrowUpDown,
} from 'lucide-react';
import api, {
  ALLOWED_UNITS,
  formatINR,
  formatDate,
  formatDateTime,
  getImageUrl,
} from '../services/api';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import { useToast } from '../hooks/useToast';
import { useAuth } from '../hooks/useAuth';

const EMPTY_FORM = {
  sku: '',
  name: '',
  category: '',
  brand: '',
  modelNumber: '',
  description: '',
  purchasePrice: '',
  sellingPrice: '',
  quantity: '0',
  minStockLevel: '5',
  unit: 'piece',
  supplier: '',
};

const notifyInventoryChanged = () => window.dispatchEvent(new Event('pe:inventory-changed'));

export function ProductsPage() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [brands, setBrands] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('table');

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [brandFilter, setBrandFilter] = useState('all');
  const [stockFilter, setStockFilter] = useState('all');
  const [sortBy, setSortBy] = useState('createdAt');
  const [order, setOrder] = useState('desc');

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [removeImage, setRemoveImage] = useState(false);
  const [saving, setSaving] = useState(false);

  const [viewProduct, setViewProduct] = useState(null);
  const [viewLoading, setViewLoading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [searchParams, setSearchParams] = useSearchParams();
  const toast = useToast();
  const { can } = useAuth();
  const canEdit = can('canManageProducts');

  const fetchMeta = useCallback(async () => {
    try {
      const [catRes, supRes] = await Promise.all([api.get('/categories'), api.get('/suppliers')]);
      setCategories(catRes.data.data || []);
      setSuppliers(supRes.data.data || []);
    } catch {
      // Handled when loading products
    }
  }, []);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        sortBy,
        order,
        limit: '200',
      });
      if (search.trim()) params.set('search', search.trim());
      if (categoryFilter !== 'all') params.set('category', categoryFilter);
      if (brandFilter !== 'all') params.set('brand', brandFilter);
      if (stockFilter !== 'all') params.set('stockStatus', stockFilter);

      const res = await api.get(`/products?${params.toString()}`);
      setProducts(res.data.data || []);
      setBrands(res.data.meta?.brands || []);
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to load products.');
    } finally {
      setLoading(false);
    }
  }, [search, categoryFilter, brandFilter, stockFilter, sortBy, order, toast]);

  useEffect(() => {
    fetchMeta();
  }, [fetchMeta]);

  useEffect(() => {
    const timer = setTimeout(() => fetchProducts(), 200);
    return () => clearTimeout(timer);
  }, [fetchProducts]);

  const openCreate = useCallback(() => {
    setEditing(null);
    setForm({
      ...EMPTY_FORM,
      category: categories[0]?._id || '',
    });
    setImageFile(null);
    setImagePreview('');
    setRemoveImage(false);
    setFormOpen(true);
  }, [categories]);

  useEffect(() => {
    if (searchParams.get('new') === '1' && canEdit) {
      openCreate();
      searchParams.delete('new');
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams, setSearchParams, canEdit, openCreate]);

  const openEdit = (product) => {
    setEditing(product);
    setForm({
      sku: product.sku || '',
      name: product.name || '',
      category: product.category?._id || product.category || '',
      brand: product.brand || '',
      modelNumber: product.modelNumber || '',
      description: product.description || '',
      purchasePrice: String(product.purchasePrice ?? ''),
      sellingPrice: String(product.sellingPrice ?? ''),
      quantity: String(product.quantity ?? 0),
      minStockLevel: String(product.minStockLevel ?? 5),
      unit: product.unit || 'piece',
      supplier: product.supplier?._id || product.supplier || '',
    });
    setImageFile(null);
    setImagePreview(product.image ? getImageUrl(product.image) : '');
    setRemoveImage(false);
    setFormOpen(true);
  };

  const openDetails = async (product) => {
    setViewProduct(product);
    setViewLoading(true);
    try {
      const res = await api.get(`/products/${product._id}`);
      setViewProduct(res.data.data);
    } catch (err) {
      toast.error(err.friendlyMessage);
    } finally {
      setViewLoading(false);
    }
  };

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Please select a valid image file.');
      return;
    }
    setImageFile(file);
    setRemoveImage(false);
    setImagePreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.sku.trim() || !form.name.trim() || !form.category || !form.brand.trim()) {
      toast.error('SKU, Product Name, Category, and Brand are required.');
      return;
    }
    if (Number(form.purchasePrice) < 0 || Number(form.sellingPrice) < 0) {
      toast.error('Prices cannot be negative.');
      return;
    }
    if (!editing && Number(form.quantity) < 0) {
      toast.error('Opening quantity cannot be negative.');
      return;
    }

    const fd = new FormData();
    Object.entries(form).forEach(([k, v]) => {
      if (editing && k === 'quantity') return; // Quantity changes happen via Stock module
      fd.append(k, v);
    });
    if (imageFile) {
      fd.append('image', imageFile);
    } else if (removeImage) {
      fd.append('removeImage', 'true');
    }

    setSaving(true);
    try {
      if (editing) {
        await api.put(`/products/${editing._id}`, fd);
        toast.success('Product updated successfully.');
      } else {
        await api.post('/products', fd);
        toast.success('Product added successfully.');
      }
      setFormOpen(false);
      fetchProducts();
      notifyInventoryChanged();
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to save product.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await api.delete(`/products/${deleteTarget._id}`);
      toast.success(res.data.message || 'Product deleted.');
      setDeleteTarget(null);
      fetchProducts();
      notifyInventoryChanged();
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to delete product.');
    } finally {
      setDeleting(false);
    }
  };

  const toggleSort = (field) => {
    if (sortBy === field) {
      setOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(field);
      setOrder('asc');
    }
  };

  const getStatusKey = (p) => {
    if (p.quantity <= 0) return 'out_of_stock';
    if (p.quantity <= p.minStockLevel) return 'low_stock';
    return 'in_stock';
  };

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Toolbar */}
      <div className="energy-card p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, SKU, brand, model..."
              className="field-input pl-10"
            />
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center p-1 rounded-xl bg-slate-100 dark:bg-navy-900 border border-slate-200 dark:border-navy-700">
              <button
                onClick={() => setViewMode('table')}
                className={`p-1.5 rounded-lg ${viewMode === 'table' ? 'bg-cyan-400 text-navy-950' : 'text-slate-500'}`}
                title="Table view"
              >
                <List className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode('grid')}
                className={`p-1.5 rounded-lg ${viewMode === 'grid' ? 'bg-cyan-400 text-navy-950' : 'text-slate-500'}`}
                title="Card view"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
            </div>
            {canEdit && (
              <button onClick={openCreate} className="btn-primary">
                <Plus className="w-4 h-4" /> Add Product
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="field-input py-2"
          >
            <option value="all">All Categories</option>
            {categories.map((c) => (
              <option key={c._id} value={c._id}>{c.name}</option>
            ))}
          </select>

          <select
            value={brandFilter}
            onChange={(e) => setBrandFilter(e.target.value)}
            className="field-input py-2"
          >
            <option value="all">All Brands</option>
            {brands.map((b) => (
              <option key={b} value={b}>{b}</option>
            ))}
          </select>

          <select
            value={stockFilter}
            onChange={(e) => setStockFilter(e.target.value)}
            className="field-input py-2"
          >
            <option value="all">All Stock Levels</option>
            <option value="in_stock">In Stock</option>
            <option value="low_stock">Low Stock</option>
            <option value="out_of_stock">Out of Stock</option>
          </select>

          <select
            value={`${sortBy}:${order}`}
            onChange={(e) => {
              const [f, o] = e.target.value.split(':');
              setSortBy(f);
              setOrder(o);
            }}
            className="field-input py-2"
          >
            <option value="createdAt:desc">Newest First</option>
            <option value="name:asc">Name (A → Z)</option>
            <option value="name:desc">Name (Z → A)</option>
            <option value="price:asc">Price (Low → High)</option>
            <option value="price:desc">Price (High → Low)</option>
            <option value="quantity:asc">Stock (Low → High)</option>
            <option value="quantity:desc">Stock (High → Low)</option>
          </select>
        </div>
      </div>

      {/* Product Listing */}
      {loading ? (
        <LoadingSpinner label="Loading electrical catalog..." />
      ) : products.length === 0 ? (
        <div className="energy-card">
          <EmptyState
            title="No products found"
            description="Adjust your search/filters or add your first electrical product."
            action={
              canEdit && (
                <button onClick={openCreate} className="btn-primary">
                  <Plus className="w-4 h-4" /> Add Product
                </button>
              )
            }
          />
        </div>
      ) : viewMode === 'table' ? (
        <div className="energy-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-navy-700 bg-slate-50/80 dark:bg-navy-900/60 text-left text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <th className="py-3.5 px-4">Product</th>
                  <th className="py-3.5 px-3">SKU</th>
                  <th className="py-3.5 px-3">Category / Brand</th>
                  <th className="py-3.5 px-3 text-right cursor-pointer hover:text-cyan-400" onClick={() => toggleSort('price')}>
                    <span className="inline-flex items-center gap-1">Price <ArrowUpDown className="w-3 h-3" /></span>
                  </th>
                  <th className="py-3.5 px-3 text-right cursor-pointer hover:text-cyan-400" onClick={() => toggleSort('quantity')}>
                    <span className="inline-flex items-center gap-1">Stock <ArrowUpDown className="w-3 h-3" /></span>
                  </th>
                  <th className="py-3.5 px-3">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-navy-700/60">
                {products.map((p) => (
                  <tr key={p._id} className="hover:bg-slate-50 dark:hover:bg-navy-800/45 transition-colors">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3 min-w-[210px]">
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
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-900 dark:text-white truncate max-w-[240px]">
                            {p.name}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {p.modelNumber || 'No model #'}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-3 font-mono text-xs font-semibold text-cyan-600 dark:text-cyan-400 whitespace-nowrap">
                      {p.sku}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <p className="text-xs font-medium text-slate-800 dark:text-slate-200">
                        {p.category?.name || 'Uncategorized'}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">{p.brand}</p>
                    </td>
                    <td className="py-3 px-3 text-right whitespace-nowrap">
                      <p className="font-display font-bold text-slate-900 dark:text-white">
                        {formatINR(p.sellingPrice)}
                      </p>
                      <p className="text-[10px] text-slate-500">Cost: {formatINR(p.purchasePrice)}</p>
                    </td>
                    <td className="py-3 px-3 text-right whitespace-nowrap">
                      <p className="font-display font-bold text-slate-900 dark:text-white">
                        {p.quantity} <span className="text-xs font-normal text-slate-500">{p.unit}</span>
                      </p>
                      <p className="text-[10px] text-slate-500">Min: {p.minStockLevel}</p>
                    </td>
                    <td className="py-3 px-3">
                      <StatusBadge status={getStatusKey(p)} />
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          onClick={() => openDetails(p)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-cyan-500 hover:bg-cyan-500/10"
                          title="View details"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        {canEdit && (
                          <>
                            <button
                              onClick={() => openEdit(p)}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-amber-500 hover:bg-amber-500/10"
                              title="Edit product"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => setDeleteTarget(p)}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-rose-500 hover:bg-rose-500/10"
                              title="Delete product"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="px-4 py-2.5 border-t border-slate-200 dark:border-navy-700 text-xs text-slate-500 dark:text-slate-400">
            Showing {products.length} product(s)
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {products.map((p) => (
            <div key={p._id} className="energy-card energy-card-hover overflow-hidden flex flex-col">
              <div className="h-40 bg-slate-100 dark:bg-navy-900 relative flex items-center justify-center overflow-hidden">
                {p.image ? (
                  <img src={getImageUrl(p.image)} alt={p.name} className="w-full h-full object-cover" />
                ) : (
                  <Package className="w-12 h-12 text-cyan-500/35" />
                )}
                <div className="absolute top-2.5 right-2.5">
                  <StatusBadge status={getStatusKey(p)} />
                </div>
                <span className="absolute bottom-2.5 left-2.5 px-2 py-0.5 rounded-md bg-navy-950/80 text-cyan-300 font-mono text-[10px] font-semibold">
                  {p.sku}
                </span>
              </div>
              <div className="p-4 flex-1 flex flex-col">
                <p className="text-[11px] font-semibold text-cyan-600 dark:text-cyan-400">
                  {p.category?.name} &bull; {p.brand}
                </p>
                <h4 className="font-semibold text-sm text-slate-900 dark:text-white mt-1 line-clamp-2 flex-1">
                  {p.name}
                </h4>
                <div className="mt-3 pt-3 border-t border-slate-200 dark:border-navy-700/70 flex items-center justify-between">
                  <div>
                    <p className="font-display font-bold text-lg text-slate-900 dark:text-white">
                      {formatINR(p.sellingPrice)}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {p.quantity} {p.unit} in stock
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button onClick={() => openDetails(p)} className="p-1.5 rounded-lg hover:bg-cyan-500/10 text-slate-400 hover:text-cyan-400">
                      <Eye className="w-4 h-4" />
                    </button>
                    {canEdit && (
                      <>
                        <button onClick={() => openEdit(p)} className="p-1.5 rounded-lg hover:bg-amber-500/10 text-slate-400 hover:text-amber-400">
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button onClick={() => setDeleteTarget(p)} className="p-1.5 rounded-lg hover:bg-rose-500/10 text-slate-400 hover:text-rose-400">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? `Edit Product — ${editing.sku}` : 'Add New Electrical Product'}
        subtitle="Unique SKU required. Stock updates after creation are tracked in Stock Control."
        size="lg"
        footer={
          <>
            <button onClick={() => setFormOpen(false)} className="btn-secondary" disabled={saving}>
              Cancel
            </button>
            <button type="submit" form="product-form" className="btn-primary" disabled={saving}>
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Add Product'}
            </button>
          </>
        }
      >
        <form id="product-form" onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="field-label">Product ID / SKU *</label>
              <input
                type="text"
                value={form.sku}
                onChange={(e) => setForm({ ...form, sku: e.target.value.toUpperCase() })}
                placeholder="e.g. WR-FIN-15R"
                className="field-input font-mono uppercase"
                required
              />
            </div>
            <div>
              <label className="field-label">Product Name *</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Finolex 1.5 sq mm FR Wire"
                className="field-input"
                required
              />
            </div>

            <div>
              <label className="field-label">Category *</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="field-input"
                required
              >
                <option value="">Select category</option>
                {categories.map((c) => (
                  <option key={c._id} value={c._id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="field-label">Brand *</label>
              <input
                type="text"
                value={form.brand}
                onChange={(e) => setForm({ ...form, brand: e.target.value })}
                placeholder="e.g. Finolex, Havells, Philips"
                className="field-input"
                required
              />
            </div>

            <div>
              <label className="field-label">Model Number</label>
              <input
                type="text"
                value={form.modelNumber}
                onChange={(e) => setForm({ ...form, modelNumber: e.target.value })}
                placeholder="e.g. FLX-FR-1.5"
                className="field-input font-mono"
              />
            </div>
            <div>
              <label className="field-label">Supplier</label>
              <select
                value={form.supplier}
                onChange={(e) => setForm({ ...form, supplier: e.target.value })}
                className="field-input"
              >
                <option value="">None / Unassigned</option>
                {suppliers.map((s) => (
                  <option key={s._id} value={s._id}>{s.companyName || s.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="field-label">Purchase Price (INR) *</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={form.purchasePrice}
                onChange={(e) => setForm({ ...form, purchasePrice: e.target.value })}
                className="field-input"
                required
              />
            </div>
            <div>
              <label className="field-label">Selling Price (INR) *</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={form.sellingPrice}
                onChange={(e) => setForm({ ...form, sellingPrice: e.target.value })}
                className="field-input"
                required
              />
            </div>

            <div>
              <label className="field-label">
                {editing ? 'Current Quantity (Read-only)' : 'Opening Quantity *'}
              </label>
              <input
                type="number"
                step="any"
                min="0"
                value={form.quantity}
                onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                className="field-input"
                disabled={Boolean(editing)}
                required={!editing}
              />
              {editing && (
                <p className="text-[11px] text-slate-500 mt-1">
                  Use Stock Control (In / Out / Adjust) to modify stock levels with audit trail.
                </p>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="field-label">Min Stock Alert *</label>
                <input
                  type="number"
                  step="any"
                  min="0"
                  value={form.minStockLevel}
                  onChange={(e) => setForm({ ...form, minStockLevel: e.target.value })}
                  className="field-input"
                  required
                />
              </div>
              <div>
                <label className="field-label">Unit *</label>
                <select
                  value={form.unit}
                  onChange={(e) => setForm({ ...form, unit: e.target.value })}
                  className="field-input capitalize"
                >
                  {ALLOWED_UNITS.map((u) => (
                    <option key={u} value={u}>{u}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div>
            <label className="field-label">Description</label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Specs, voltage rating, length, warranty info..."
              className="field-input"
            />
          </div>

          {/* Image Upload */}
          <div>
            <label className="field-label">Product Image</label>
            <div className="flex flex-wrap items-center gap-4">
              {imagePreview ? (
                <div className="relative w-20 h-20 rounded-xl overflow-hidden border border-cyan-400/40">
                  <img src={imagePreview} alt="Preview" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => {
                      setImageFile(null);
                      setImagePreview('');
                      setRemoveImage(true);
                    }}
                    className="absolute top-1 right-1 p-0.5 rounded-full bg-rose-600 text-white"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ) : (
                <div className="w-20 h-20 rounded-xl border border-dashed border-slate-300 dark:border-navy-600 flex items-center justify-center text-slate-400">
                  <Package className="w-6 h-6" />
                </div>
              )}
              <label className="btn-secondary cursor-pointer text-xs">
                <Upload className="w-4 h-4" />
                Upload Image
                <input type="file" accept="image/*" onChange={handleImageChange} className="hidden" />
              </label>
              <span className="text-[11px] text-slate-500">JPG, PNG, WEBP up to 5 MB</span>
            </div>
          </div>
        </form>
      </Modal>

      {/* Product Details Modal */}
      <Modal
        open={Boolean(viewProduct)}
        onClose={() => setViewProduct(null)}
        title={viewProduct?.name || 'Product Details'}
        subtitle={viewProduct ? `SKU: ${viewProduct.sku} • Added ${formatDate(viewProduct.createdAt)}` : ''}
        size="lg"
      >
        {viewProduct && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row gap-5">
              <div className="w-full sm:w-44 h-44 rounded-2xl bg-slate-100 dark:bg-navy-900 border border-slate-200 dark:border-navy-700 overflow-hidden flex items-center justify-center flex-shrink-0">
                {viewProduct.image ? (
                  <img src={getImageUrl(viewProduct.image)} alt={viewProduct.name} className="w-full h-full object-cover" />
                ) : (
                  <Package className="w-12 h-12 text-cyan-500/40" />
                )}
              </div>
              <div className="flex-1 grid grid-cols-2 gap-3 text-sm">
                <div><p className="text-[11px] text-slate-500">Category</p><p className="font-semibold">{viewProduct.category?.name}</p></div>
                <div><p className="text-[11px] text-slate-500">Brand</p><p className="font-semibold">{viewProduct.brand}</p></div>
                <div><p className="text-[11px] text-slate-500">Model Number</p><p className="font-mono">{viewProduct.modelNumber || '-'}</p></div>
                <div><p className="text-[11px] text-slate-500">Status</p><StatusBadge status={getStatusKey(viewProduct)} /></div>
                <div><p className="text-[11px] text-slate-500">Purchase Price</p><p className="font-bold">{formatINR(viewProduct.purchasePrice)}</p></div>
                <div><p className="text-[11px] text-slate-500">Selling Price</p><p className="font-bold text-cyan-600 dark:text-cyan-400">{formatINR(viewProduct.sellingPrice)}</p></div>
                <div><p className="text-[11px] text-slate-500">Available Stock</p><p className="font-bold">{viewProduct.quantity} {viewProduct.unit}</p></div>
                <div><p className="text-[11px] text-slate-500">Min Stock Level</p><p className="font-semibold">{viewProduct.minStockLevel} {viewProduct.unit}</p></div>
              </div>
            </div>

            {viewProduct.description && (
              <div className="rounded-xl p-3.5 bg-slate-50 dark:bg-navy-900 border border-slate-200 dark:border-navy-700 text-sm text-slate-600 dark:text-slate-300">
                {viewProduct.description}
              </div>
            )}

            <div>
              <h4 className="font-display font-bold text-sm mb-2">Recent Stock Movements</h4>
              {viewLoading ? (
                <LoadingSpinner label="Loading movement history..." />
              ) : (viewProduct.movements || []).length === 0 ? (
                <p className="text-xs text-slate-500">No stock movements recorded yet.</p>
              ) : (
                <div className="rounded-xl border border-slate-200 dark:border-navy-700 overflow-hidden">
                  <table className="w-full text-xs">
                    <thead className="bg-slate-50 dark:bg-navy-900 text-slate-500 uppercase">
                      <tr>
                        <th className="py-2 px-3 text-left">Type</th>
                        <th className="py-2 px-3 text-right">Prev</th>
                        <th className="py-2 px-3 text-right">+/-</th>
                        <th className="py-2 px-3 text-right">New</th>
                        <th className="py-2 px-3 text-left">Date</th>
                        <th className="py-2 px-3 text-left">Notes</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200/70 dark:divide-navy-700/60">
                      {viewProduct.movements.map((m) => (
                        <tr key={m._id}>
                          <td className="py-2 px-3"><StatusBadge status={m.movementType} /></td>
                          <td className="py-2 px-3 text-right">{m.previousQuantity}</td>
                          <td className="py-2 px-3 text-right font-semibold">
                            {m.addedQuantity > 0 && <span className="text-emerald-500">+{m.addedQuantity}</span>}
                            {m.removedQuantity > 0 && <span className="text-rose-500">-{m.removedQuantity}</span>}
                          </td>
                          <td className="py-2 px-3 text-right font-bold">{m.newQuantity}</td>
                          <td className="py-2 px-3 whitespace-nowrap">{formatDateTime(m.movementDate)}</td>
                          <td className="py-2 px-3 text-slate-500 truncate max-w-[180px]">{m.notes}</td>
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
        title="Delete Product?"
        message={`Are you sure you want to remove "${deleteTarget?.name}" (${deleteTarget?.sku}) from active inventory? Historical sales records and invoices will remain safely preserved.`}
      />
    </div>
  );
}

export default ProductsPage;

