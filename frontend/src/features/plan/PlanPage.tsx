import { useCallback, useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { apiClient } from '../../lib/axios';
import { Plan } from '../../types';
import type { PlanType } from '../../store/useSearchCriteriaStore';
import { MovieCard } from '../../shared/components/MovieCard';
import { FullScreenSpinner } from '../../shared/components/Spinner';
import { ErrorMessage } from '../../shared/components/ErrorMessage';
import { useFavorites } from '../../shared/hooks/useFavorites';
import { useHistory } from '../../shared/hooks/useHistory';
import { useAuth } from '../../contexts/AuthContext';
import { useLoginModalStore } from '../../store/useLoginModalStore';
import { MovieDetailModal } from '../movie/MovieDetailModal';

const PLAN_TYPE_LABEL: Record<PlanType, string> = {
  single: '1本',
  double: '2本',
  triple: '3本',
};

const ALL_PLAN_TYPES: PlanType[] = ['single', 'double', 'triple'];

export const PlanPage = () => {
  const [searchParams] = useSearchParams();
  const [plans, setPlans] = useState<Plan[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { user } = useAuth();
  const { open: openLoginModal } = useLoginModalStore();
  const { favoriteIds, toggle } = useFavorites();
  const { getStatus, mark } = useHistory();
  const [selectedMovieId, setSelectedMovieId] = useState<number | null>(null);

  const minutesRaw = Number(searchParams.get('minutes') ?? 0);
  const availableMinutes = isNaN(minutesRaw) || minutesRaw <= 0 ? 0 : minutesRaw;
  const providerIds = (searchParams.get('providers') ?? '')
    .split(',')
    .map(Number)
    .filter((n) => !isNaN(n) && n > 0);
  const genreIds = (searchParams.get('genres') ?? '')
    .split(',')
    .map(Number)
    .filter((n) => !isNaN(n) && n > 0);
  const minRating = Number(searchParams.get('minRating') ?? 0) || undefined;
  const yearFrom = Number(searchParams.get('yearFrom') ?? 0) || undefined;
  const yearTo = Number(searchParams.get('yearTo') ?? 0) || undefined;
  const planTypesParam = searchParams.get('planTypes');
  const activePlanTypes: PlanType[] = planTypesParam
    ? (planTypesParam.split(',').filter((t): t is PlanType => ALL_PLAN_TYPES.includes(t as PlanType)))
    : ALL_PLAN_TYPES;

  const fetchPlans = useCallback(async (page?: number) => {
    if (availableMinutes <= 0 || providerIds.length === 0) return;
    setIsLoading(true);
    setError(null);
    try {
      const body: Record<string, unknown> = { availableMinutes, providerIds };
      if (genreIds.length > 0) body.genreIds = genreIds;
      if (minRating) body.minRating = minRating;
      if (yearFrom) body.yearFrom = yearFrom;
      if (yearTo) body.yearTo = yearTo;
      if (page) body.page = page;
      const { data } = await apiClient.post('/plans/generate', body);
      setPlans(data.plans);
    } catch {
      setError('プランの取得に失敗しました。再試行してください。');
    } finally {
      setIsLoading(false);
    }
  // providerIds/genreIds は毎レンダーで新配列になるため join(',') で文字列化して比較する。
  // exhaustive-deps は配列メソッドの戻り値を依存として認識しないため無効化している。
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [availableMinutes, providerIds.join(','), genreIds.join(','), minRating, yearFrom, yearTo]);

  // シャッフル: ページ 2〜5 をランダム選択して別の映画候補を取得する
  const handleShuffle = useCallback(() => {
    const page = Math.floor(Math.random() * 4) + 2; // 2〜5
    fetchPlans(page);
  }, [fetchPlans]);

  useEffect(() => {
    fetchPlans();
  }, [fetchPlans]);

  const handleToggleFavorite = (movie: Plan['movies'][0]) => {
    if (!user) {
      openLoginModal();
      return;
    }
    toggle({
      movieId: movie.id,
      title: movie.title,
      posterPath: movie.posterPath,
      runtime: movie.runtime,
      voteAverage: movie.voteAverage,
    });
  };

  const filteredPlans = plans.filter((p) => activePlanTypes.includes(p.type));

  if (isLoading) return <FullScreenSpinner />;

  return (
    <main className="mx-auto max-w-2xl p-6">
      {selectedMovieId && (
        <MovieDetailModal
          movieId={selectedMovieId}
          onClose={() => setSelectedMovieId(null)}
        />
      )}
      <div className="mb-6 flex items-center gap-4">
        <Link to="/" className="text-sm text-primary hover:underline">
          ← 条件を変更
        </Link>
        <h1 className="text-xl font-bold">プラン提案</h1>
        <button
          onClick={handleShuffle}
          className="ml-auto rounded border border-primary px-3 py-1 text-sm text-primary transition-colors hover:bg-primary hover:text-white"
        >
          シャッフル
        </button>
      </div>

      {error && <ErrorMessage message={error} onRetry={() => fetchPlans()} />}

      {!error && filteredPlans.length === 0 && (
        <p className="text-secondary">条件に合う映画が見つかりませんでした。</p>
      )}

      <div className="space-y-6">
        {filteredPlans.map((plan, i) => (
          <div key={plan.movies.map((m) => m.id).join('-')} className="rounded-xl border border-gray-200 p-4 shadow-sm">
            <p className="mb-3 flex items-center gap-2 text-sm font-medium text-secondary">
              <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs text-primary">
                {PLAN_TYPE_LABEL[plan.type]}プラン
              </span>
              プラン {i + 1}　合計 {plan.totalMinutes} 分
            </p>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              {plan.movies.map((movie) => (
                <MovieCard
                  key={movie.id}
                  movie={movie}
                  isFavorite={favoriteIds.has(movie.id)}
                  onToggleFavorite={() => handleToggleFavorite(movie)}
                  watchStatus={user ? getStatus(movie.id) : null}
                  onMarkWatched={user ? () => mark(movie, 'watched') : undefined}
                  onMarkToWatch={user ? () => mark(movie, 'to_watch') : undefined}
                  onClick={() => setSelectedMovieId(movie.id)}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </main>
  );
};
