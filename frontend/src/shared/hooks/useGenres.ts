import { useEffect, useState } from 'react';
import { Genre } from '../../types';
import { apiClient } from '../../lib/axios';

// TMDB の日本語訳が一般的でないジャンルを上書きする
// 例: 「履歴」→「歴史」(History)、「謎」→「ミステリー」(Mystery)、「西洋」→「西部劇」(Western)
const GENRE_NAME_OVERRIDES: Record<number, string> = {
  36:   '歴史',      // TMDB: 履歴 (History)
  9648: 'ミステリー', // TMDB: 謎   (Mystery)
  37:   '西部劇',    // TMDB: 西洋  (Western)
};

const applyOverrides = (genres: Genre[]): Genre[] =>
  genres.map((g) =>
    GENRE_NAME_OVERRIDES[g.id] ? { ...g, name: GENRE_NAME_OVERRIDES[g.id] } : g,
  );

export const useGenres = () => {
  const [genres, setGenres] = useState<Genre[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiClient
      .get<{ genres: Genre[] }>('/masters/genres')
      .then((res) => setGenres(applyOverrides(res.data.genres)))
      .catch(() => setError('ジャンルの取得に失敗しました'))
      .finally(() => setLoading(false));
  }, []);

  return { genres, loading, error };
};
