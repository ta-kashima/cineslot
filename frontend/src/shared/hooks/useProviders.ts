import { useEffect, useState } from 'react';
import { Provider } from '../../types';
import { apiClient } from '../../lib/axios';

export const useProviders = () => {
  const [providers, setProviders] = useState<Provider[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiClient
      .get<{ providers: Provider[] }>('/masters/providers')
      .then((res) => setProviders(res.data.providers))
      .catch(() => setError('配信サービスの取得に失敗しました'))
      .finally(() => setLoading(false));
  }, []);

  return { providers, loading, error };
};
