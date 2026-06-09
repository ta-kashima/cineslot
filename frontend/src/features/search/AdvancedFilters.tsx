import { useSearchCriteriaStore } from '../../store/useSearchCriteriaStore';
import { useGenres } from '../../shared/hooks/useGenres';
import { Spinner } from '../../shared/components/Spinner';
import { ErrorMessage } from '../../shared/components/ErrorMessage';

const CURRENT_YEAR = new Date().getFullYear();

export const AdvancedFilters = () => {
  const { criteria, setGenres, setRating, setYearRange } = useSearchCriteriaStore();
  const { genres, loading, error } = useGenres();

  const toggleGenre = (id: number) => {
    setGenres(
      criteria.genreIds.includes(id)
        ? criteria.genreIds.filter((g) => g !== id)
        : [...criteria.genreIds, id],
    );
  };

  return (
    <div className="space-y-4 rounded-lg border border-gray-200 bg-gray-50 p-4">
      {/* ジャンル */}
      <div>
        <label className="mb-2 block text-sm font-medium">ジャンル（複数可）</label>
        {error && <ErrorMessage message={error} />}
        {loading ? (
          <Spinner size="sm" />
        ) : (
          <div className="flex flex-wrap gap-2">
            {genres.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => toggleGenre(g.id)}
                className={`rounded-full px-3 py-1 text-xs border transition-colors ${
                  criteria.genreIds.includes(g.id)
                    ? 'bg-primary text-white border-primary'
                    : 'border-gray-300 text-gray-600 hover:border-primary'
                }`}
              >
                {g.name}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* 評価 */}
      <div>
        <label className="mb-1 block text-sm font-medium">評価</label>
        <p className="mb-2 text-xs text-gray-400">指定した評価以上の映画が表示されます</p>
        <div className="flex items-center gap-1">
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              type="button"
              onClick={() => setRating(criteria.minRating === star * 2 ? 0 : star * 2)}
              className={`text-2xl transition-colors ${
                criteria.minRating >= star * 2 ? 'text-yellow-400' : 'text-gray-300'
              }`}
            >
              ★
            </button>
          ))}
        </div>
      </div>

      {/* 公開年 */}
      <div className="flex items-center gap-3">
        <div className="flex-1">
          <label className="mb-1 block text-sm font-medium">公開年（から）</label>
          <input
            type="number"
            min={1900}
            max={CURRENT_YEAR}
            placeholder="例: 2000"
            value={criteria.yearFrom ?? ''}
            onChange={(e) =>
              setYearRange(e.target.value ? Number(e.target.value) : undefined, criteria.yearTo)
            }
            className="w-full rounded border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
          />
        </div>
        <span className="mt-5 text-gray-400">〜</span>
        <div className="flex-1">
          <label className="mb-1 block text-sm font-medium">（まで）</label>
          <input
            type="number"
            min={1900}
            max={CURRENT_YEAR}
            placeholder={String(CURRENT_YEAR)}
            value={criteria.yearTo ?? ''}
            onChange={(e) =>
              setYearRange(criteria.yearFrom, e.target.value ? Number(e.target.value) : undefined)
            }
            className="w-full rounded border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
          />
        </div>
      </div>
    </div>
  );
};
