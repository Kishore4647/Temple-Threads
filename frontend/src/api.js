const API_BASE = '';

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, options);
  if (!res.ok) {
    let msg = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      if (data?.detail) msg = data.detail;
    } catch {
      // ignore json parse error
    }
    throw new Error(msg);
  }
  return res.json();
}

export const api = {
  getSettings: () => request('/api/settings'),
  getCategories: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.product_line) qs.set('product_line', params.product_line);
    if (params.active_only !== undefined) qs.set('active_only', String(params.active_only));
    return request(`/api/categories?${qs.toString()}`);
  },
  getProducts: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.product_line) qs.set('product_line', params.product_line);
    if (params.category_id) qs.set('category_id', String(params.category_id));
    if (params.search) qs.set('search', params.search);
    if (params.active_only !== undefined) qs.set('active_only', String(params.active_only));
    return request(`/api/products?${qs.toString()}`);
  },
  createOrder: (payload) =>
    request('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),

  // Admin APIs
  verifyAdmin: (pin) =>
    request('/api/admin/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin }),
    }),
  getAdminStats: () => request('/api/admin/stats'),
  createCategory: (payload) =>
    request('/api/admin/categories', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  updateCategory: (id, payload) =>
    request(`/api/admin/categories/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  deleteCategory: (id) =>
    request(`/api/admin/categories/${id}`, { method: 'DELETE' }),

  createProduct: (payload) =>
    request('/api/admin/products', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  updateProduct: (id, payload) =>
    request(`/api/admin/products/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  deleteProduct: (id) =>
    request(`/api/admin/products/${id}`, { method: 'DELETE' }),

  uploadImage: async (file) => {
    const fd = new FormData();
    fd.append('file', file);
    return request('/api/admin/upload', { method: 'POST', body: fd });
  },

  getOrders: () => request('/api/admin/orders'),
  updateOrderStatus: (id, status) =>
    request(`/api/admin/orders/${id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    }),
  updateSettings: (payload) =>
    request('/api/admin/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
};

export function formatINR(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount || 0);
}
