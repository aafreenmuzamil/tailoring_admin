import api from './api';

export const fetchServices = async (params = {}) => {
  const { data } = await api.get('/services', {
    params: { includeInactive: true, ...params },
  });
  return data;
};

export const createService = async (formData) => {
  const { data } = await api.post('/services', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data;
};

export const updateService = async (id, formData) => {
  const { data } = await api.put(`/services/${id}`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data;
};

export const deleteService = async (id) => {
  const { data } = await api.delete(`/services/${id}`);
  return data;
};
