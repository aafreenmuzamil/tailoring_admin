import api from './api';

export const fetchSetupStatus = async () => {
  const { data } = await api.get('/auth/setup-status');
  return data;
};

export const registerFirstAdmin = async (payload) => {
  const { data } = await api.post('/auth/register', payload);
  return data;
};

export const loginAdmin = async (credentials) => {
  const { data } = await api.post('/auth/login', credentials);
  return data;
};

export const fetchCurrentAdmin = async () => {
  const { data } = await api.get('/auth/me');
  return data;
};

export const logoutAdmin = async () => {
  const { data } = await api.post('/auth/logout');
  return data;
};
