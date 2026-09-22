import axios from 'axios';

const BASE_URL = 'http://localhost:8000/api';

const api = axios.create({ baseURL: BASE_URL, timeout: 10000 });

export const predictQuality = (params) => api.post('/predict', params);
export const simulate = (params) => api.post('/simulate', params);
export const autoOptimize = (params) => api.post('/auto-optimize', params);
export const applyParameters = (params) => api.post('/apply-parameters', params);
export const getProductionSummary = () => api.get('/analytics/production');
export const getModelPerformance = () => api.get('/analytics/model');
export const getParameterStats = () => api.get('/analytics/parameters');
export const getCorrelation = () => api.get('/analytics/correlation');
export const getAlerts = () => api.get('/alerts');
export const getDefaults = () => api.get('/predict/defaults');

export default api;
