import api from './api.js';

export async function uploadDocument(productId, formData, onUploadProgress) {
  const { data } = await api.post(
    `/documents/upload/${encodeURIComponent(productId)}`,
    formData,
    {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress,
    },
  );
  return data;
}

export async function getDocumentAccess(documentId) {
  const { data } = await api.get(`/documents/${encodeURIComponent(documentId)}`);
  return data;
}

export async function deleteDocument(documentId) {
  const { data } = await api.delete(`/documents/${encodeURIComponent(documentId)}`);
  return data;
}
