import api from './api';

export const fetchSetupStatus = async () => {
  const { data } = await api.get('/auth/setup-status');
  return data;
};

export const registerAdmin = async (payload) => {
  const { data } = await api.post('/auth/register', payload);
  return data;
};

export const verifyRegistrationOtp = async (payload) => {
  const { data } = await api.post('/auth/verify-registration-otp', payload);
  return data;
};

export const loginAdmin = async (credentials) => {
  const { data } = await api.post('/auth/login', credentials);
  return data;
};

export const forgotPasswordRequest = async (payload) => {
  const { data } = await api.post('/auth/forgot-password', payload);
  return data;
};

export const verifyResetOtp = async (payload) => {
  const { data } = await api.post('/auth/verify-reset-otp', payload);
  return data;
};

export const resetPasswordRequest = async (payload) => {
  const { data } = await api.post('/auth/reset-password', payload);
  return data;
};

export const resendOtpRequest = async (payload) => {
  const { data } = await api.post('/auth/resend-otp', payload);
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
