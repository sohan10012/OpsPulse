import { apiRequest } from './client.js';

export const authApi = {
  me: () => apiRequest('/auth/me'),
  login: (data) => apiRequest('/auth/login', { method: 'POST', body: data }),
  register: (data) => apiRequest('/auth/register', { method: 'POST', body: data }),
  logout: () => apiRequest('/auth/logout', { method: 'POST' }),
};

export const accountApi = {
  updateProfile: (data) => apiRequest('/account/profile', { method: 'PATCH', body: data }),
  updatePassword: (data) => apiRequest('/account/password', { method: 'PATCH', body: data }),
};

export const dashboardApi = {
  summary: (range = '24h') => apiRequest('/dashboard/summary', { params: { range } }),
  analytics: (range = '24h') => apiRequest('/dashboard/analytics', { params: { range } }),
};

export const servicesApi = {
  list: (params) => apiRequest('/services', { params }),
  get: (id) => apiRequest(`/services/${id}`),
  create: (data) => apiRequest('/services', { method: 'POST', body: data }),
  update: (id, data) => apiRequest(`/services/${id}`, { method: 'PATCH', body: data }),
  remove: (id) => apiRequest(`/services/${id}`, { method: 'DELETE' }),
  triggerCheck: (id) => apiRequest(`/services/${id}/check`, { method: 'POST' }),
  toggleMonitoring: (id, monitoringEnabled) =>
    apiRequest(`/services/${id}/monitoring`, { method: 'PATCH', body: { monitoringEnabled } }),
  checks: (id, params) => apiRequest(`/services/${id}/checks`, { params }),
  analytics: (id, range = '24h') => apiRequest(`/services/${id}/analytics`, { params: { range } }),
};

export const incidentsApi = {
  list: (params) => apiRequest('/incidents', { params }),
  get: (id) => apiRequest(`/incidents/${id}`),
  create: (data) => apiRequest('/incidents', { method: 'POST', body: data }),
  update: (id, data) => apiRequest(`/incidents/${id}`, { method: 'PATCH', body: data }),
  acknowledge: (id) => apiRequest(`/incidents/${id}/acknowledge`, { method: 'POST' }),
  addNote: (id, message) => apiRequest(`/incidents/${id}/notes`, { method: 'POST', body: { message } }),
  resolve: (id, resolutionNotes) =>
    apiRequest(`/incidents/${id}/resolve`, { method: 'POST', body: { resolutionNotes } }),
};

export const activityApi = {
  list: (params) => apiRequest('/activity', { params }),
};
