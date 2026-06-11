import axios from 'axios';
import { getIdToken } from './cognito';

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? '/api',
});

// リクエスト時に Cognito IDトークンを自動付与
apiClient.interceptors.request.use(async (config) => {
  const token = await getIdToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// 401 時はトークンを強制リフレッシュして 1 回だけリトライ（トークン期限切れ対策）
apiClient.interceptors.response.use(undefined, async (error) => {
  if (error.response?.status === 401 && !error.config._retried) {
    error.config._retried = true;
    const token = await getIdToken(true);
    if (token) {
      error.config.headers.Authorization = `Bearer ${token}`;
      return apiClient.request(error.config);
    }
  }
  return Promise.reject(error);
});
