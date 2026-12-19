import api from './api';

export const fetchGalleryItems = async (params = {}) => {
  const { data } = await api.get('/gallery', { params });
  return data;
};

export const createGalleryItem = async (formData) => {
  const { data } = await api.post('/gallery', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data;
};

export const updateGalleryItem = async (id, formData) => {
  const { data } = await api.put(`/gallery/${id}`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data;
};

export const deleteGalleryItem = async (id) => {
  const { data } = await api.delete(`/gallery/${id}`);
  return data;
};
