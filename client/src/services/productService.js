import api from './api.js';

export async function getProducts(params = {}, config = {}) {
  const { data } = await api.get('/products', { ...config, params });
  return data;
}

export async function getDashboardStats(config = {}) {
  const { data } = await api.get('/products/stats', config);
  return data;
}

export async function getProductById(id, config = {}) {
  const { data } = await api.get(`/products/${encodeURIComponent(id)}`, config);
  return data;
}

export async function createProduct(product) {
  const { data } = await api.post('/products', product);
  return data;
}

export async function updateProduct(id, product) {
  const { data } = await api.put(`/products/${encodeURIComponent(id)}`, product);
  return data;
}

export async function deleteProduct(id) {
  const { data } = await api.delete(`/products/${encodeURIComponent(id)}`);
  return data;
}
