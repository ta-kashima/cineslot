import { useCallback, useEffect, useRef, useState } from 'react';
import { apiClient } from '../../lib/axios';
import { useAuth } from '../../contexts/AuthContext';

export interface FavoriteMovie {
  movieId: number;
  title: string;
  posterPath: string | null;
  runtime: number;
  voteAverage: number;
}

export const useFavorites = () => {
  const { user } = useAuth();
  const [favoriteIds, setFavoriteIds] = useState<Set<number>>(new Set());
  const [favorites, setFavorites] = useState<FavoriteMovie[]>([]);
  const [loading, setLoading] = useState(false);

  // toggle 内で常に最新の favoriteIds を参照するための ref
  // （StrictMode で state updater が 2 回呼ばれる副作用を避けるために使用）
  const favoriteIdsRef = useRef<Set<number>>(new Set());

  const updateFavoriteIds = useCallback((next: Set<number>) => {
    favoriteIdsRef.current = next;
    setFavoriteIds(next);
  }, []);

  const fetchFavorites = useCallback(async () => {
    if (!user) {
      updateFavoriteIds(new Set());
      setFavorites([]);
      return;
    }
    setLoading(true);
    try {
      const res = await apiClient.get<{ favorites: FavoriteMovie[] }>('/favorites');
      setFavorites(res.data.favorites);
      updateFavoriteIds(new Set(res.data.favorites.map((f) => f.movieId)));
    } catch (err) {
      console.error('お気に入りの取得に失敗しました', err);
    } finally {
      setLoading(false);
    }
  }, [user, updateFavoriteIds]);

  useEffect(() => {
    fetchFavorites();
  }, [fetchFavorites]);

  const toggle = useCallback(
    async (movie: FavoriteMovie) => {
      if (!user) return;

      const isFav = favoriteIdsRef.current.has(movie.movieId);

      // Optimistic update：API 完了を待たずに UI を先行更新
      const optimisticIds = new Set(favoriteIdsRef.current);
      isFav ? optimisticIds.delete(movie.movieId) : optimisticIds.add(movie.movieId);
      updateFavoriteIds(optimisticIds);

      try {
        if (isFav) {
          await apiClient.delete(`/favorites/${movie.movieId}`);
          setFavorites((prev) => prev.filter((f) => f.movieId !== movie.movieId));
        } else {
          await apiClient.post('/favorites', movie);
          setFavorites((prev) => [...prev, movie]);
        }
      } catch (err) {
        console.error('お気に入りの更新に失敗しました', err);
        // favorites リストは楽観的更新していないため favoriteIds のみロールバック
        const rollbackIds = new Set(favoriteIdsRef.current);
        isFav ? rollbackIds.add(movie.movieId) : rollbackIds.delete(movie.movieId);
        updateFavoriteIds(rollbackIds);
      }
    },
    [user, updateFavoriteIds],
  );

  return { favoriteIds, favorites, loading, toggle, refetch: fetchFavorites };
};
