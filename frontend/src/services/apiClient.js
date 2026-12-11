import axios from 'axios';
import { supabase } from './supabaseClient';

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  timeout: 25000
});

apiClient.interceptors.request.use(async (config) => {
  if (supabase) {
    const { data } = await supabase.auth.getSession();
    const token = data?.session?.access_token;
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const serverMsg = error.response?.data?.error || error.message || 'Request failed.';
    const customError = new Error(serverMsg);
    customError.status = error.response?.status;
    customError.code = error.response?.data?.code;
    return Promise.reject(customError);
  }
);

export default apiClient;
