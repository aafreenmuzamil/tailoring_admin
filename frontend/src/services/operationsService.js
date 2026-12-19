import api from './api';

export const fetchEnquiries = async (params = {}) => {
  const { data } = await api.get('/enquiries', { params });
  return data;
};

export const updateEnquiryStatus = async (id, status) => {
  const { data } = await api.put(`/enquiries/${id}/status`, { status });
  return data;
};

export const fetchAppointments = async (params = {}) => {
  const { data } = await api.get('/appointments', { params });
  return data;
};

export const updateAppointmentStatus = async (id, status) => {
  const { data } = await api.put(`/appointments/${id}/status`, { status });
  return data;
};

export const fetchOrders = async (params = {}) => {
  const { data } = await api.get('/orders', { params });
  return data;
};

export const updateOrderStatus = async (id, status) => {
  const { data } = await api.put(`/orders/${id}/status`, { status });
  return data;
};

export const fetchReviews = async (params = {}) => {
  const { data } = await api.get('/reviews', { params });
  return data;
};
