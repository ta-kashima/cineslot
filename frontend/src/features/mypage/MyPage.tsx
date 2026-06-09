import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useHistory } from '../../shared/hooks/useHistory';
import { MovieCard } from '../../shared/components/MovieCard';
import { Spinner } from '../../shared/components/Spinner';
import { ErrorMessage } from '../../shared/components/ErrorMessage';
import { MovieDetailModal } from '../movie/MovieDetailModal';
import { apiClient } from '../../lib/axios';
import { MovieSummary, HistoryStats, ViewHistoryItem } from '../../types';

const toMovieSummary = (item: ViewHistoryItem): MovieSummary => ({
  id: item.movieId,
  title: item.title,
  posterPath: item.posterPath,
  runtime: item.runtime,
  voteAverage: item.voteAverage,
  genreIds: [],
});

export const MyPage = () => {
  const { user } = useAuth();
  const { history, loading: historyLoading, getStatus, mark } = useHistory();
  const [recommendations, setRecommendations] = useState<MovieSummary[]>([]);
  const [stats, setStats] = useState<HistoryStats | null>(null);
  const [recLoading, setRecLoading] = useState(true);
  const [recError, setRecError] = useState<string | null>(null);
  const [selectedMovieId, setSelectedMovieId] = useState<number | null>(null);

  useEffect(() => {
    setRecLoading(true);
    Promise.allSettled([
      apiClient.get<{ recommendations: MovieSummary[] }>('/recommendations'),
      apiClient.get<{ stats: HistoryStats }>('/history/stats'),
    ])
      .then(([recResult, statsResult]) => {
        if (recResult.status === 'fulfilled') {
          setRecommendations(recResult.value.data.recommendations);
        } else {
          setRecError('おすすめの取得に失敗しました');
        }
        if (statsResult.status === 'fulfilled') {
          setStats(statsResult.value.data.stats);
        }
      })
      .finally(() => setRecLoading(false));
  }, []);

  const toWatchList = history.filter((h) => h.status === 'to_watch');
  const watchedList = history.filter((h) => h.status === 'watched');

  return (
    <main className="mx-auto max-w-3xl space-y-10 p-6">
      {selectedMovieId && (
        <MovieDetailModal
          movieId={selectedMovieId}
          onClose={() => setSelectedMovieId(null)}
        />
      )}
      {/* プロフィール */}
      <section>
        <h1 className="mb-1 text-2xl font-bold">マイページ</h1>
        <p className="text-sm text-gray-500">{user?.email}</p>
      </section>

      {/* 統計サマリ */}
      {stats && (
        <section className="grid grid-cols-3 gap-4 text-center">
          <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
            <p className="text-3xl font-bold text-green-500">{stats.watchedCount}</p>
            <p className="mt-1 text-xs text-gray-500">観た映画</p>
          </div>
          <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
            <p className="text-3xl font-bold text-blue-500">{stats.toWatchCount}</p>
            <p className="mt-1 text-xs text-gray-500">観る予定</p>
          </div>
          <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
            <p className="text-3xl font-bold text-yellow-500">{stats.avgRating > 0 ? stats.avgRating.toFixed(1) : '-'}</p>
            <p className="mt-1 text-xs text-gray-500">平均評価</p>
          </div>
        </section>
      )}

      {/* あなたへのおすすめ */}
      <section>
        <h2 className="mb-3 text-lg font-bold">あなたへのおすすめ</h2>
        {recLoading ? (
          <div className="flex justify-center py-8">
            <Spinner size="lg" />
          </div>
        ) : recError ? (
          <ErrorMessage message={recError} />
        ) : recommendations.length === 0 ? (
          <p className="text-sm text-gray-500">
            おすすめを生成するために
            <Link to="/preferences" className="ml-1 text-primary hover:underline">
              ジャンル嗜好設定
            </Link>
            を行ってください。
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {recommendations.map((movie) => (
              <MovieCard
                key={movie.id}
                movie={movie}
                watchStatus={getStatus(movie.id)}
                onMarkWatched={() => mark(movie, 'watched')}
                onMarkToWatch={() => mark(movie, 'to_watch')}
                onClick={() => setSelectedMovieId(movie.id)}
              />
            ))}
          </div>
        )}
      </section>

      {/* 観る予定リスト */}
      <section>
        <h2 className="mb-3 text-lg font-bold">観る予定 ({toWatchList.length})</h2>
        {historyLoading ? (
          <div className="flex justify-center py-4">
            <Spinner />
          </div>
        ) : toWatchList.length === 0 ? (
          <p className="text-sm text-gray-500">まだ「観る予定」に登録した映画はありません</p>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
            {toWatchList.map((item) => {
              const movie = toMovieSummary(item);
              return (
                <MovieCard
                  key={item.movieId}
                  movie={movie}
                  watchStatus={getStatus(item.movieId)}
                  onMarkWatched={() => mark(movie, 'watched')}
                  onMarkToWatch={() => mark(movie, 'to_watch')}
                  onClick={() => setSelectedMovieId(item.movieId)}
                />
              );
            })}
          </div>
        )}
      </section>

      {/* 視聴済みリスト */}
      <section>
        <h2 className="mb-3 text-lg font-bold">観た映画 ({watchedList.length})</h2>
        {historyLoading ? (
          <div className="flex justify-center py-4">
            <Spinner />
          </div>
        ) : watchedList.length === 0 ? (
          <p className="text-sm text-gray-500">まだ「観た」に登録した映画はありません</p>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
            {watchedList.map((item) => {
              const movie = toMovieSummary(item);
              return (
                <MovieCard
                  key={item.movieId}
                  movie={movie}
                  watchStatus={getStatus(item.movieId)}
                  onMarkWatched={() => mark(movie, 'watched')}
                  onMarkToWatch={() => mark(movie, 'to_watch')}
                  onClick={() => setSelectedMovieId(item.movieId)}
                />
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
};
