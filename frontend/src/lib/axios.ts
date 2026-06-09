import axios from 'axios';
import { auth } from './firebase';

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? '/api',
});

// リクエスト時に Firebase IDトークンを自動付与（localStorage に保存しないためセキュア）
apiClient.interceptors.request.use(async (config) => {
  const user = auth.currentUser;
  if (user) {
    const token = await user.getIdToken();
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// 401 時はトークンを強制リフレッシュして 1 回だけリトライ（トークン期限切れ対策）
apiClient.interceptors.response.use(undefined, async (error) => {
  if (error.response?.status === 401 && !error.config._retried) {
    error.config._retried = true;
    const user = auth.currentUser;
    if (user) {
      const token = await user.getIdToken(true);
      error.config.headers.Authorization = `Bearer ${token}`;
      return apiClient.request(error.config);
    }
  }
  return Promise.reject(error);
});
