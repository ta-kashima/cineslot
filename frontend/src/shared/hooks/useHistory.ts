import { useCallback, useEffect, useRef, useState } from 'react';
import { apiClient } from '../../lib/axios';
import { useAuth } from '../../contexts/AuthContext';
import { ViewHistoryItem, WatchStatus, MovieSummary } from '../../types';

export const useHistory = () => {
  const { user } = useAuth();
  const [history, setHistory] = useState<ViewHistoryItem[]>([]);
  const [loading, setLoading] = useState(false);

  // stale closure 対策: ref で最新の状態を保持
  const historyRef = useRef<ViewHistoryItem[]>([]);
  const updateHistory = useCallback((next: ViewHistoryItem[]) => {
    historyRef.current = next;
    setHistory(next);
  }, []);

  const fetchHistory = useCallback(async () => {
    if (!user) {
      updateHistory([]);
      return;
    }
    setLoading(true);
    try {
      const res = await apiClient.get<{ history: ViewHistoryItem[] }>('/history');
      updateHistory(res.data.history);
    } catch (err) {
      console.error('視聴履歴の取得に失敗しました', err);
    } finally {
      setLoading(false);
    }
  }, [user, updateHistory]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  const getStatus = useCallback((movieId: number): WatchStatus | null => {
    return historyRef.current.find((h) => h.movieId === movieId)?.status ?? null;
  }, []);

  const mark = useCallback(
    async (movie: MovieSummary, status: WatchStatus) => {
      if (!user) return;

      const prev = historyRef.current.find((h) => h.movieId === movie.id);

      // 同じステータスをもう一度押したら削除（トグル）
      if (prev?.status === status) {
        const snapshot = historyRef.current;
        updateHistory(snapshot.filter((h) => h.movieId !== movie.id));
        try {
          await apiClient.delete(`/history/${movie.id}`);
        } catch (err) {
          console.error('視聴履歴の削除に失敗しました', err);
          updateHistory(snapshot);
        }
        return;
      }

      // 楽観的更新
      const newItem: ViewHistoryItem = {
        movieId: movie.id,
        status,
        title: movie.title,
        posterPath: movie.posterPath,
        runtime: movie.runtime,
        voteAverage: movie.voteAverage,
        watchedAt: status === 'watched' ? new Date().toISOString() : null,
      };
      const optimistic = prev
        ? historyRef.current.map((h) => (h.movieId === movie.id ? newItem : h))
        : [...historyRef.current, newItem];
      updateHistory(optimistic);

      try {
        await apiClient.post('/history', {
          movieId: movie.id,
          status,
          title: movie.title,
          posterPath: movie.posterPath,
          runtime: movie.runtime,
          voteAverage: movie.voteAverage,
        });
      } catch (err) {
        console.error('視聴履歴の更新に失敗しました', err);
        // ロールバック
        updateHistory(prev
          ? historyRef.current.map((h) => (h.movieId === movie.id ? prev : h))
          : historyRef.current.filter((h) => h.movieId !== movie.id));
      }
    },
    [user, updateHistory],
  );

  return { history, loading, getStatus, mark, refetch: fetchHistory };
};
