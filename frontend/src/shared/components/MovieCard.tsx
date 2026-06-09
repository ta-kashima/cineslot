import { MovieSummary, WatchStatus } from '../../types';
import { StarRating } from './StarRating';

const TMDB_BASE = import.meta.env.VITE_TMDB_IMAGE_BASE_URL ?? 'https://image.tmdb.org/t/p';
const TMDB_IMAGE_BASE = `${TMDB_BASE}/w342`;
const TMDB_LOGO_BASE = `${TMDB_BASE}/original`;

interface Props {
  movie: MovieSummary;
  isFavorite?: boolean;
  onToggleFavorite?: () => void;
  watchStatus?: WatchStatus | null;
  onMarkWatched?: () => void;
  onMarkToWatch?: () => void;
  onClick?: () => void;
}

export const MovieCard = ({
  movie,
  isFavorite = false,
  onToggleFavorite,
  watchStatus,
  onMarkWatched,
  onMarkToWatch,
  onClick,
}: Props) => {
  const posterUrl = movie.posterPath
    ? `${TMDB_IMAGE_BASE}${movie.posterPath}`
    : null;

  return (
    <div
      className={`relative overflow-hidden rounded-xl bg-white shadow-md transition-shadow hover:shadow-lg ${onClick ? 'cursor-pointer' : ''}`}
      onClick={onClick}
    >
      {posterUrl ? (
        <img
          src={posterUrl}
          alt={movie.title}
          className="h-64 w-full object-cover"
          loading="lazy"
        />
      ) : (
        <div className="flex h-64 w-full items-center justify-center bg-gray-200 text-gray-400 text-sm">
          No Image
        </div>
      )}

      {onToggleFavorite && (
        <button
          onClick={(e) => { e.stopPropagation(); onToggleFavorite(); }}
          className="absolute right-2 top-2 rounded-full bg-white/80 p-1.5 text-xl leading-none shadow transition-colors hover:bg-white"
          aria-label={isFavorite ? 'お気に入り解除' : 'お気に入りに追加'}
        >
          {isFavorite ? '♥' : '♡'}
        </button>
      )}

      <div className="p-3">
        <h3 className="truncate font-semibold text-gray-900" title={movie.title}>
          {movie.title}
        </h3>
        <div className="mt-1 flex items-center justify-between text-sm text-gray-500">
          <span>{movie.runtime}分</span>
          <StarRating value={Math.round(movie.voteAverage) / 2} readonly size="sm" />
        </div>
        {movie.providers && movie.providers.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1">
            {movie.providers.map((p) => (
              <img
                key={p.id}
                src={`${TMDB_LOGO_BASE}${p.logoPath}`}
                alt={p.name}
                title={p.name}
                className="h-5 w-5 rounded"
              />
            ))}
          </div>
        )}
        {(onMarkWatched || onMarkToWatch) && (
          <div className="mt-2 flex gap-1">
            {onMarkWatched && (
              <button
                onClick={(e) => { e.stopPropagation(); onMarkWatched(); }}
                title="観た"
                className={`flex-1 rounded py-1 text-xs transition-colors ${
                  watchStatus === 'watched'
                    ? 'bg-green-500 text-white'
                    : 'border border-gray-300 text-gray-500 hover:bg-green-50 hover:text-green-600'
                }`}
              >
                ✓ 観た
              </button>
            )}
            {onMarkToWatch && (
              <button
                onClick={(e) => { e.stopPropagation(); onMarkToWatch(); }}
                title="観る予定"
                className={`flex-1 rounded py-1 text-xs transition-colors ${
                  watchStatus === 'to_watch'
                    ? 'bg-blue-500 text-white'
                    : 'border border-gray-300 text-gray-500 hover:bg-blue-50 hover:text-blue-600'
                }`}
              >
                ⊕ 予定
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
