import { useEffect, useState } from 'react';
import {
  ArrowUpDown,
  Edit3,
  ImagePlus,
  Lock,
  Package,
  Plus,
  Settings,
  ShoppingCart,
  Tag,
  Trash2,
  Upload,
} from 'lucide-react';
import { api, formatINR } from '../api';

const EMPTY_PRODUCT = {
  id: null,
  name: '',
  product_line: 'hair_clips',
  category_id: '',
  description: '',
  price: '',
  original_price: '',
  stock: 10,
  fabric_or_material: '',
  care_instructions: '',
  badge_text: '',
  is_featured: false,
  is_bestseller: false,
  is_active: true,
  images: [],
};

const EMPTY_CATEGORY = {
  id: null,
  name: '',
  product_line: 'sarees',
  description: '',
  display_order: 1,
  is_active: true,
};

export default function AdminPanel({ onDataChanged, showToast }) {
  const [unlocked, setUnlocked] = useState(
    () => sessionStorage.getItem('tt_admin_unlocked') === '1'
  );
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');

  const [tab, setTab] = useState('products'); // products | categories | orders | settings
  const [stats, setStats] = useState(null);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [orders, setOrders] = useState([]);
  const [settingsForm, setSettingsForm] = useState({
    store_name: '',
    tagline: '',
    announcement_text: '',
    free_shipping_threshold: 999,
    shipping_fee: 79,
    whatsapp_number: '',
    contact_email: '',
    admin_pin: '',
  });

  // Product editor state
  const [editingProduct, setEditingProduct] = useState(null);
  const [prodFilter, setProdFilter] = useState('all');
  const [prodSearch, setProdSearch] = useState('');
  const [newImageUrl, setNewImageUrl] = useState('');
  const [uploadingImg, setUploadingImg] = useState(false);

  // Category editor state
  const [editingCategory, setEditingCategory] = useState(null);

  const loadAllAdminData = async () => {
    try {
      const [st, prods, cats, ords, sets] = await Promise.all([
        api.getAdminStats(),
        api.getProducts({ active_only: false }),
        api.getCategories({ active_only: false }),
        api.getOrders(),
        api.getSettings(),
      ]);
      setStats(st);
      setProducts(prods);
      setCategories(cats);
      setOrders(ords);
      setSettingsForm({
        store_name: sets.store_name || '',
        tagline: sets.tagline || '',
        announcement_text: sets.announcement_text || '',
        free_shipping_threshold: sets.free_shipping_threshold ?? 999,
        shipping_fee: sets.shipping_fee ?? 79,
        whatsapp_number: sets.whatsapp_number || '',
        contact_email: sets.contact_email || '',
        admin_pin: '',
      });
    } catch (err) {
      showToast?.(err.message || 'Failed to load admin data');
    }
  };

  useEffect(() => {
    if (unlocked) {
      loadAllAdminData();
    }
  }, [unlocked]);

  const handleVerifyPin = async (e) => {
    e.preventDefault();
    setPinError('');
    try {
      await api.verifyAdmin(pinInput);
      sessionStorage.setItem('tt_admin_unlocked', '1');
      setUnlocked(true);
    } catch (err) {
      setPinError(err.message || 'Invalid PIN');
    }
  };

  if (!unlocked) {
    return (
      <div className="panel-card" style={{ maxWidth: 400, margin: '32px auto', textAlign: 'center' }}>
        <Lock size={34} style={{ color: 'var(--gold-dark)', margin: '0 auto 10px' }} />
        <h2 style={{ fontFamily: 'var(--font-serif)', color: 'var(--green)', margin: '0 0 6px' }}>
          Temple Threads Admin
        </h2>
        <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', margin: '0 0 16px' }}>
          Enter your admin PIN to manage products, categories, orders &amp; store settings.
        </p>
        <form onSubmit={handleVerifyPin} style={{ display: 'grid', gap: 10 }}>
          <input
            type="password"
            className="field-input"
            placeholder="Admin PIN (default: 1234)"
            value={pinInput}
            onChange={(e) => setPinInput(e.target.value)}
            required
          />
          {pinError && (
            <div style={{ color: 'var(--danger)', fontSize: '0.8rem', fontWeight: 600 }}>
              {pinError}
            </div>
          )}
          <button type="submit" className="btn-primary">
            Unlock Admin Dashboard
          </button>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => setPinInput('1234')}
          >
            Fill Demo PIN (1234)
          </button>
        </form>
      </div>
    );
  }

  // Filtered products
  const filteredProducts = products.filter((p) => {
    if (prodFilter !== 'all' && p.product_line !== prodFilter) return false;
    if (prodSearch.trim()) {
      const q = prodSearch.toLowerCase();
      return (
        p.name.toLowerCase().includes(q) ||
        (p.category_name || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  // Product Form handlers
  const openNewProduct = () => {
    const defaultCat = categories.find((c) => c.product_line === 'hair_clips') || categories[0];
    setEditingProduct({
      ...EMPTY_PRODUCT,
      product_line: defaultCat?.product_line || 'hair_clips',
      category_id: defaultCat?.id || '',
    });
  };

  const openEditProduct = (p) => {
    setEditingProduct({
      id: p.id,
      name: p.name,
      product_line: p.product_line,
      category_id: p.category_id,
      description: p.description || '',
      price: p.price,
      original_price: p.original_price ?? '',
      stock: p.stock,
      fabric_or_material: p.fabric_or_material || '',
      care_instructions: p.care_instructions || '',
      badge_text: p.badge_text || '',
      is_featured: p.is_featured,
      is_bestseller: p.is_bestseller,
      is_active: p.is_active,
      images: (p.images || []).map((img, i) => ({
        url: img.url,
        sort_order: i,
        is_primary: i === 0,
      })),
    });
  };

  const handleImageFileUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setUploadingImg(true);
    try {
      const uploaded = [];
      for (const file of files) {
        const res = await api.uploadImage(file);
        uploaded.push({
          url: res.url,
          sort_order: editingProduct.images.length + uploaded.length,
          is_primary: editingProduct.images.length === 0 && uploaded.length === 0,
        });
      }
      setEditingProduct((prev) => ({
        ...prev,
        images: [...prev.images, ...uploaded],
      }));
      showToast?.(`Uploaded ${uploaded.length} image(s)`);
    } catch (err) {
      showToast?.(err.message || 'Image upload failed');
    } finally {
      setUploadingImg(false);
      e.target.value = '';
    }
  };

  const addImageByUrl = () => {
    if (!newImageUrl.trim()) return;
    setEditingProduct((prev) => ({
      ...prev,
      images: [
        ...prev.images,
        {
          url: newImageUrl.trim(),
          sort_order: prev.images.length,
          is_primary: prev.images.length === 0,
        },
      ],
    }));
    setNewImageUrl('');
  };

  const setPrimaryImage = (idx) => {
    setEditingProduct((prev) => {
      const next = [...prev.images];
      const [chosen] = next.splice(idx, 1);
      next.unshift(chosen);
      return {
        ...prev,
        images: next.map((img, i) => ({ ...img, sort_order: i, is_primary: i === 0 })),
      };
    });
  };

  const removeProductImage = (idx) => {
    setEditingProduct((prev) => ({
      ...prev,
      images: prev.images
        .filter((_, i) => i !== idx)
        .map((img, i) => ({ ...img, sort_order: i, is_primary: i === 0 })),
    }));
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    const payload = {
      name: editingProduct.name.trim(),
      product_line: editingProduct.product_line,
      category_id: Number(editingProduct.category_id),
      description: editingProduct.description,
      price: Number(editingProduct.price),
      original_price: editingProduct.original_price ? Number(editingProduct.original_price) : null,
      stock: Number(editingProduct.stock),
      fabric_or_material: editingProduct.fabric_or_material,
      care_instructions: editingProduct.care_instructions,
      badge_text: editingProduct.badge_text,
      is_featured: Boolean(editingProduct.is_featured),
      is_bestseller: Boolean(editingProduct.is_bestseller),
      is_active: Boolean(editingProduct.is_active),
      images: editingProduct.images.map((img, i) => ({
        url: img.url,
        sort_order: i,
        is_primary: i === 0,
      })),
    };
    try {
      if (editingProduct.id) {
        await api.updateProduct(editingProduct.id, payload);
        showToast?.('Product updated');
      } else {
        await api.createProduct(payload);
        showToast?.('Product added');
      }
      setEditingProduct(null);
      await loadAllAdminData();
      onDataChanged?.();
    } catch (err) {
      showToast?.(err.message || 'Could not save product');
    }
  };

  const handleDeleteProduct = async (p) => {
    if (!window.confirm(`Delete "${p.name}"?`)) return;
    try {
      await api.deleteProduct(p.id);
      showToast?.('Product deleted');
      await loadAllAdminData();
      onDataChanged?.();
    } catch (err) {
      showToast?.(err.message || 'Delete failed');
    }
  };

  // Category Form handlers
  const handleSaveCategory = async (e) => {
    e.preventDefault();
    const payload = {
      name: editingCategory.name.trim(),
      product_line: editingCategory.product_line,
      description: editingCategory.description,
      display_order: Number(editingCategory.display_order) || 0,
      is_active: Boolean(editingCategory.is_active),
    };
    try {
      if (editingCategory.id) {
        await api.updateCategory(editingCategory.id, payload);
        showToast?.('Category updated');
      } else {
        await api.createCategory(payload);
        showToast?.('Category created');
      }
      setEditingCategory(null);
      await loadAllAdminData();
      onDataChanged?.();
    } catch (err) {
      showToast?.(err.message || 'Could not save category');
    }
  };

  const handleDeleteCategory = async (c) => {
    if (!window.confirm(`Delete category "${c.name}"?`)) return;
    try {
      await api.deleteCategory(c.id);
      showToast?.('Category deleted');
      await loadAllAdminData();
      onDataChanged?.();
    } catch (err) {
      showToast?.(err.message || 'Cannot delete category');
    }
  };

  const handleOrderStatusChange = async (orderId, status) => {
    try {
      await api.updateOrderStatus(orderId, status);
      showToast?.(`Order updated to ${status}`);
      await loadAllAdminData();
    } catch (err) {
      showToast?.(err.message || 'Update failed');
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    const payload = {
      store_name: settingsForm.store_name,
      tagline: settingsForm.tagline,
      announcement_text: settingsForm.announcement_text,
      free_shipping_threshold: Number(settingsForm.free_shipping_threshold),
      shipping_fee: Number(settingsForm.shipping_fee),
      whatsapp_number: settingsForm.whatsapp_number,
      contact_email: settingsForm.contact_email,
    };
    if (settingsForm.admin_pin.trim().length >= 4) {
      payload.admin_pin = settingsForm.admin_pin.trim();
    }
    try {
      await api.updateSettings(payload);
      showToast?.('Store settings saved');
      setSettingsForm((prev) => ({ ...prev, admin_pin: '' }));
      onDataChanged?.();
    } catch (err) {
      showToast?.(err.message || 'Could not save settings');
    }
  };

  const lineCategories = editingProduct
    ? categories.filter((c) => c.product_line === editingProduct.product_line)
    : [];

  return (
    <div className="admin-wrap">
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
        <div>
          <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.7rem', color: 'var(--green)', margin: 0 }}>
            Admin Studio
          </h1>
          <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-muted)' }}>
            Manage products, saree &amp; flower clip categories, orders, and store settings
          </p>
        </div>
        <button
          type="button"
          className="btn-secondary"
          onClick={() => {
            sessionStorage.removeItem('tt_admin_unlocked');
            setUnlocked(false);
          }}
        >
          Lock Admin
        </button>
      </div>

      {/* Stats */}
      {stats && (
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-label">Active Products</div>
            <div className="stat-value">{stats.active_products} / {stats.total_products}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Categories</div>
            <div className="stat-value">{stats.total_categories}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Pending Orders</div>
            <div className="stat-value">{stats.pending_orders} / {stats.total_orders}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Total Revenue</div>
            <div className="stat-value">{formatINR(stats.revenue)}</div>
          </div>
        </div>
      )}

      {/* Admin Tabs */}
      <div className="admin-tabs">
        <button
          type="button"
          className={`chip-btn ${tab === 'products' ? 'active' : ''}`}
          onClick={() => setTab('products')}
        >
          <Package size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} />
          Products ({products.length})
        </button>
        <button
          type="button"
          className={`chip-btn ${tab === 'categories' ? 'active' : ''}`}
          onClick={() => setTab('categories')}
        >
          <Tag size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} />
          Categories ({categories.length})
        </button>
        <button
          type="button"
          className={`chip-btn ${tab === 'orders' ? 'active' : ''}`}
          onClick={() => setTab('orders')}
        >
          <ShoppingCart size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} />
          Orders ({orders.length})
        </button>
        <button
          type="button"
          className={`chip-btn ${tab === 'settings' ? 'active' : ''}`}
          onClick={() => setTab('settings')}
        >
          <Settings size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} />
          Store Settings
        </button>
      </div>

      {/* ---------------- PRODUCTS TAB ---------------- */}
      {tab === 'products' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {editingProduct ? (
            <form className="panel-card" onSubmit={handleSaveProduct} style={{ display: 'grid', gap: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h2 style={{ fontFamily: 'var(--font-serif)', margin: 0, color: 'var(--green)' }}>
                  {editingProduct.id ? 'Edit Product' : 'Add New Product'}
                </h2>
                <button type="button" className="btn-secondary" onClick={() => setEditingProduct(null)}>
                  Cancel
                </button>
              </div>

              <div className="form-grid two-col">
                <div>
                  <label className="field-label">Product Line *</label>
                  <select
                    className="field-input"
                    value={editingProduct.product_line}
                    onChange={(e) => {
                      const line = e.target.value;
                      const firstCat = categories.find((c) => c.product_line === line);
                      setEditingProduct({
                        ...editingProduct,
                        product_line: line,
                        category_id: firstCat ? firstCat.id : '',
                      });
                    }}
                  >
                    <option value="hair_clips">Designer &amp; Flower Hair Clips</option>
                    <option value="sarees">Sarees</option>
                  </select>
                </div>

                <div>
                  <label className="field-label">Category *</label>
                  <select
                    className="field-input"
                    required
                    value={editingProduct.category_id}
                    onChange={(e) => setEditingProduct({ ...editingProduct, category_id: e.target.value })}
                  >
                    <option value="">Select category...</option>
                    {lineCategories.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="field-label">Product Name *</label>
                <input
                  className="field-input"
                  required
                  value={editingProduct.name}
                  onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })}
                  placeholder="e.g. Temple Lotus Hair Clip or Kanjivaram Silk Saree"
                />
              </div>

              <div className="form-grid two-col">
                <div>
                  <label className="field-label">Selling Price (₹) *</label>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    className="field-input"
                    required
                    value={editingProduct.price}
                    onChange={(e) => setEditingProduct({ ...editingProduct, price: e.target.value })}
                  />
                </div>
                <div>
                  <label className="field-label">Original / MRP Price (₹)</label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    className="field-input"
                    value={editingProduct.original_price}
                    onChange={(e) => setEditingProduct({ ...editingProduct, original_price: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-grid two-col">
                <div>
                  <label className="field-label">Stock Quantity *</label>
                  <input
                    type="number"
                    min="0"
                    className="field-input"
                    required
                    value={editingProduct.stock}
                    onChange={(e) => setEditingProduct({ ...editingProduct, stock: e.target.value })}
                  />
                </div>
                <div>
                  <label className="field-label">Badge Label (optional)</label>
                  <input
                    className="field-input"
                    value={editingProduct.badge_text}
                    onChange={(e) => setEditingProduct({ ...editingProduct, badge_text: e.target.value })}
                    placeholder="e.g. Handmade, Royal Weave, New"
                  />
                </div>
              </div>

              <div>
                <label className="field-label">Description</label>
                <textarea
                  className="field-input"
                  rows={3}
                  value={editingProduct.description}
                  onChange={(e) => setEditingProduct({ ...editingProduct, description: e.target.value })}
                />
              </div>

              <div className="form-grid two-col">
                <div>
                  <label className="field-label">Fabric / Material</label>
                  <input
                    className="field-input"
                    value={editingProduct.fabric_or_material}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, fabric_or_material: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className="field-label">Care Instructions</label>
                  <input
                    className="field-input"
                    value={editingProduct.care_instructions}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, care_instructions: e.target.value })
                    }
                  />
                </div>
              </div>

              {/* Multi-image manager */}
              <div
                style={{
                  border: '1px dashed var(--gold)',
                  borderRadius: 12,
                  padding: 12,
                  background: 'var(--ivory)',
                }}
              >
                <div className="field-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <ImagePlus size={16} /> Product Images (first image is cover)
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
                  <label className="btn-secondary" style={{ cursor: 'pointer' }}>
                    <Upload size={15} />
                    {uploadingImg ? 'Uploading...' : 'Upload Photos'}
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      hidden
                      onChange={handleImageFileUpload}
                    />
                  </label>
                  <div style={{ display: 'flex', gap: 6, flex: 1, minWidth: 220 }}>
                    <input
                      className="field-input"
                      placeholder="Or paste image URL (/static/... or https://...)"
                      value={newImageUrl}
                      onChange={(e) => setNewImageUrl(e.target.value)}
                    />
                    <button type="button" className="btn-secondary" onClick={addImageByUrl}>
                      Add
                    </button>
                  </div>
                </div>

                {editingProduct.images.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                    {editingProduct.images.map((img, idx) => (
                      <div
                        key={idx}
                        style={{
                          width: 96,
                          borderRadius: 10,
                          overflow: 'hidden',
                          border: idx === 0 ? '2px solid var(--green)' : '1px solid var(--gold-border)',
                          background: '#fff',
                        }}
                      >
                        <img
                          src={img.url}
                          alt={`Product ${idx + 1}`}
                          style={{ width: '100%', height: 78, objectFit: 'cover' }}
                        />
                        <div style={{ display: 'flex', justifyContent: 'space-between', padding: 4, fontSize: '0.68rem' }}>
                          <button
                            type="button"
                            onClick={() => setPrimaryImage(idx)}
                            style={{
                              border: 'none',
                              background: 'none',
                              color: idx === 0 ? 'var(--green)' : 'var(--gold-dark)',
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                          >
                            {idx === 0 ? 'Cover' : 'Set Cover'}
                          </button>
                          <button
                            type="button"
                            onClick={() => removeProductImage(idx)}
                            style={{ border: 'none', background: 'none', color: 'var(--danger)', cursor: 'pointer' }}
                          >
                            ✕
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, fontSize: '0.86rem', fontWeight: 600 }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <input
                    type="checkbox"
                    checked={editingProduct.is_active}
                    onChange={(e) => setEditingProduct({ ...editingProduct, is_active: e.target.checked })}
                  />
                  Active (visible in store)
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <input
                    type="checkbox"
                    checked={editingProduct.is_featured}
                    onChange={(e) => setEditingProduct({ ...editingProduct, is_featured: e.target.checked })}
                  />
                  Featured
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <input
                    type="checkbox"
                    checked={editingProduct.is_bestseller}
                    onChange={(e) => setEditingProduct({ ...editingProduct, is_bestseller: e.target.checked })}
                  />
                  Bestseller
                </label>
              </div>

              <div style={{ display: 'flex', gap: 10 }}>
                <button type="submit" className="btn-primary">
                  {editingProduct.id ? 'Save Changes' : 'Create Product'}
                </button>
                <button type="button" className="btn-secondary" onClick={() => setEditingProduct(null)}>
                  Cancel
                </button>
              </div>
            </form>
          ) : (
            <>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', flex: 1 }}>
                  <select
                    className="sort-select"
                    value={prodFilter}
                    onChange={(e) => setProdFilter(e.target.value)}
                  >
                    <option value="all">All Lines</option>
                    <option value="hair_clips">Flower Hair Clips</option>
                    <option value="sarees">Sarees</option>
                  </select>
                  <input
                    className="field-input"
                    style={{ maxWidth: 240, padding: '7px 12px' }}
                    placeholder="Search products..."
                    value={prodSearch}
                    onChange={(e) => setProdSearch(e.target.value)}
                  />
                </div>
                <button type="button" className="btn-primary" onClick={openNewProduct}>
                  <Plus size={16} /> Add Product
                </button>
              </div>

              <div style={{ display: 'grid', gap: 10 }}>
                {filteredProducts.map((p) => (
                  <div
                    key={p.id}
                    className="panel-card"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 12,
                      padding: 12,
                      opacity: p.is_active ? 1 : 0.65,
                    }}
                  >
                    <img
                      src={p.images?.[0]?.url || '/logo.png'}
                      alt={p.name}
                      style={{ width: 62, height: 68, objectFit: 'cover', borderRadius: 10 }}
                    />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: '0.7rem', color: 'var(--gold-dark)', fontWeight: 700, textTransform: 'uppercase' }}>
                        {p.product_line === 'sarees' ? 'Saree' : 'Hair Clip'} • {p.category_name}
                      </div>
                      <div style={{ fontFamily: 'var(--font-serif)', fontWeight: 700, fontSize: '1.08rem', color: 'var(--green)' }}>
                        {p.name}
                      </div>
                      <div style={{ fontSize: '0.84rem', fontWeight: 600 }}>
                        {formatINR(p.price)} • Stock: {p.stock} {!p.is_active && '• (Hidden)'}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        type="button"
                        className="btn-secondary"
                        aria-label={`Edit ${p.name}`}
                        onClick={() => openEditProduct(p)}
                      >
                        <Edit3 size={15} />
                      </button>
                      <button
                        type="button"
                        className="btn-danger"
                        aria-label={`Delete ${p.name}`}
                        onClick={() => handleDeleteProduct(p)}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {/* ---------------- CATEGORIES TAB ---------------- */}
      {tab === 'categories' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {editingCategory ? (
            <form className="panel-card" onSubmit={handleSaveCategory} style={{ display: 'grid', gap: 12 }}>
              <h2 style={{ fontFamily: 'var(--font-serif)', margin: 0, color: 'var(--green)' }}>
                {editingCategory.id ? 'Edit Category' : 'Add Category'}
              </h2>
              <div className="form-grid two-col">
                <div>
                  <label className="field-label">Category Name *</label>
                  <input
                    className="field-input"
                    required
                    value={editingCategory.name}
                    onChange={(e) => setEditingCategory({ ...editingCategory, name: e.target.value })}
                    placeholder="e.g. Kanjivaram Silk Saree"
                  />
                </div>
                <div>
                  <label className="field-label">Product Line *</label>
                  <select
                    className="field-input"
                    value={editingCategory.product_line}
                    onChange={(e) =>
                      setEditingCategory({ ...editingCategory, product_line: e.target.value })
                    }
                  >
                    <option value="sarees">Sarees</option>
                    <option value="hair_clips">Designer &amp; Flower Hair Clips</option>
                  </select>
                </div>
              </div>
              <div className="form-grid two-col">
                <div>
                  <label className="field-label">Display Order</label>
                  <input
                    type="number"
                    className="field-input"
                    value={editingCategory.display_order}
                    onChange={(e) =>
                      setEditingCategory({ ...editingCategory, display_order: e.target.value })
                    }
                  />
                </div>
                <div style={{ display: 'flex', alignItems: 'center', paddingTop: 22 }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600, fontSize: '0.88rem' }}>
                    <input
                      type="checkbox"
                      checked={editingCategory.is_active}
                      onChange={(e) =>
                        setEditingCategory({ ...editingCategory, is_active: e.target.checked })
                      }
                    />
                    Active in storefront
                  </label>
                </div>
              </div>
              <div>
                <label className="field-label">Description</label>
                <textarea
                  className="field-input"
                  rows={2}
                  value={editingCategory.description}
                  onChange={(e) =>
                    setEditingCategory({ ...editingCategory, description: e.target.value })
                  }
                />
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="submit" className="btn-primary">Save Category</button>
                <button type="button" className="btn-secondary" onClick={() => setEditingCategory(null)}>
                  Cancel
                </button>
              </div>
            </form>
          ) : (
            <>
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => setEditingCategory({ ...EMPTY_CATEGORY })}
                >
                  <Plus size={16} /> Add Category
                </button>
              </div>
              <div style={{ display: 'grid', gap: 10 }}>
                {categories.map((c) => (
                  <div
                    key={c.id}
                    className="panel-card"
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}
                  >
                    <div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--gold-dark)', fontWeight: 700, textTransform: 'uppercase' }}>
                        {c.product_line === 'sarees' ? 'Sarees' : 'Hair Clips'} • Order #{c.display_order} • {c.product_count} products
                      </div>
                      <div style={{ fontFamily: 'var(--font-serif)', fontSize: '1.12rem', fontWeight: 700, color: 'var(--green)' }}>
                        {c.name} {!c.is_active && '(Inactive)'}
                      </div>
                      {c.description && (
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{c.description}</div>
                      )}
                    </div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={() => setEditingCategory({ ...c })}
                      >
                        <Edit3 size={15} />
                      </button>
                      <button
                        type="button"
                        className="btn-danger"
                        onClick={() => handleDeleteCategory(c)}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {/* ---------------- ORDERS TAB ---------------- */}
      {tab === 'orders' && (
        <div style={{ display: 'grid', gap: 12 }}>
          {orders.length === 0 ? (
            <div className="panel-card" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
              No customer orders placed yet.
            </div>
          ) : (
            orders.map((ord) => (
              <div key={ord.id} className="panel-card" style={{ display: 'grid', gap: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                  <div>
                    <strong style={{ color: 'var(--green)', fontSize: '1rem' }}>{ord.order_number}</strong>
                    <span style={{ marginLeft: 8, fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                      {ord.customer_name} • {ord.customer_phone}
                    </span>
                  </div>
                  <select
                    className="sort-select"
                    value={ord.status}
                    onChange={(e) => handleOrderStatusChange(ord.id, e.target.value)}
                  >
                    {['Pending', 'Confirmed', 'Packed', 'Shipped', 'Delivered', 'Cancelled'].map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                  {ord.shipping_address}, {ord.city} - {ord.pincode} • Payment: {ord.payment_method}
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {ord.items.map((it) => (
                    <span
                      key={it.id}
                      style={{
                        background: 'var(--ivory)',
                        border: '1px solid var(--gold-border)',
                        borderRadius: 8,
                        padding: '4px 8px',
                        fontSize: '0.78rem',
                      }}
                    >
                      {it.product_name} × {it.quantity} ({formatINR(it.line_total)})
                    </span>
                  ))}
                </div>
                <div style={{ fontWeight: 700, color: 'var(--green)', fontSize: '0.92rem' }}>
                  Total: {formatINR(ord.total)}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* ---------------- SETTINGS TAB ---------------- */}
      {tab === 'settings' && (
        <form className="panel-card" onSubmit={handleSaveSettings} style={{ display: 'grid', gap: 12 }}>
          <h2 style={{ fontFamily: 'var(--font-serif)', margin: 0, color: 'var(--green)' }}>
            Storefront &amp; Shipping Settings
          </h2>
          <div className="form-grid two-col">
            <div>
              <label className="field-label">Store Name</label>
              <input
                className="field-input"
                value={settingsForm.store_name}
                onChange={(e) => setSettingsForm({ ...settingsForm, store_name: e.target.value })}
              />
            </div>
            <div>
              <label className="field-label">Tagline</label>
              <input
                className="field-input"
                value={settingsForm.tagline}
                onChange={(e) => setSettingsForm({ ...settingsForm, tagline: e.target.value })}
              />
            </div>
          </div>
          <div>
            <label className="field-label">Top Announcement Banner</label>
            <input
              className="field-input"
              value={settingsForm.announcement_text}
              onChange={(e) => setSettingsForm({ ...settingsForm, announcement_text: e.target.value })}
            />
          </div>
          <div className="form-grid two-col">
            <div>
              <label className="field-label">Free Shipping Above (₹)</label>
              <input
                type="number"
                className="field-input"
                value={settingsForm.free_shipping_threshold}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, free_shipping_threshold: e.target.value })
                }
              />
            </div>
            <div>
              <label className="field-label">Standard Shipping Fee (₹)</label>
              <input
                type="number"
                className="field-input"
                value={settingsForm.shipping_fee}
                onChange={(e) => setSettingsForm({ ...settingsForm, shipping_fee: e.target.value })}
              />
            </div>
          </div>
          <div className="form-grid two-col">
            <div>
              <label className="field-label">WhatsApp Number</label>
              <input
                className="field-input"
                value={settingsForm.whatsapp_number}
                onChange={(e) => setSettingsForm({ ...settingsForm, whatsapp_number: e.target.value })}
              />
            </div>
            <div>
              <label className="field-label">Contact Email</label>
              <input
                className="field-input"
                value={settingsForm.contact_email}
                onChange={(e) => setSettingsForm({ ...settingsForm, contact_email: e.target.value })}
              />
            </div>
          </div>
          <div>
            <label className="field-label">Change Admin PIN (leave blank to keep current)</label>
            <input
              type="password"
              className="field-input"
              placeholder="New PIN (min 4 chars)"
              value={settingsForm.admin_pin}
              onChange={(e) => setSettingsForm({ ...settingsForm, admin_pin: e.target.value })}
            />
          </div>
          <div>
            <button type="submit" className="btn-primary">Save Settings</button>
          </div>
        </form>
      )}
    </div>
  );
}
