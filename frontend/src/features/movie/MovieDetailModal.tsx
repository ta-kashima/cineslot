import { useEffect, useRef, useState } from 'react';
import { apiClient } from '../../lib/axios';
import { StarRating } from '../../shared/components/StarRating';
import { Spinner } from '../../shared/components/Spinner';

const TMDB_BASE = import.meta.env.VITE_TMDB_IMAGE_BASE_URL ?? 'https://image.tmdb.org/t/p';

interface CastMember {
  id: number;
  name: string;
  character: string;
  profile_path: string | null;
  order: number;
}

interface Video {
  id: string;
  key: string;
  name: string;
  site: string;
  type: string;
}

interface WatchProvider {
  provider_id: number;
  provider_name: string;
  logo_path: string;
}

interface MovieDetail {
  id: number;
  title: string;
  original_title: string;
  overview: string;
  poster_path: string | null;
  backdrop_path: string | null;
  release_date: string;
  runtime: number;
  vote_average: number;
  genres: { id: number; name: string }[];
  credits?: { cast: CastMember[] };
  videos?: { results: Video[] };
  'watch/providers'?: {
    results?: { JP?: { flatrate?: WatchProvider[] } };
  };
}

interface Props {
  movieId: number;
  onClose: () => void;
}

export const MovieDetailModal = ({ movieId, onClose }: Props) => {
  const [movie, setMovie] = useState<MovieDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    setLoading(true);
    setError(false);
    apiClient
      .get<{ movie: MovieDetail }>(`/movies/${movieId}`)
      .then((res) => setMovie(res.data.movie))
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, [movieId]);

  // onClose を ref に保持して ESC リスナーの再登録を防ぐ
  const onCloseRef = useRef(onClose);
  useEffect(() => { onCloseRef.current = onClose; }, [onClose]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onCloseRef.current(); };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, []);

  // スクロールロック
  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, []);

  const trailer = movie?.videos?.results.find(
    (v) => v.site === 'YouTube' && v.type === 'Trailer',
  );
  const cast = movie?.credits?.cast.slice(0, 8) ?? [];
  const providers = movie?.['watch/providers']?.results?.JP?.flatrate ?? [];
  const releaseYear = movie?.release_date?.slice(0, 4) ?? '';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      onClick={onClose}
    >
      <div
        className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 閉じるボタン */}
        <button
          onClick={onClose}
          className="absolute right-3 top-3 z-10 rounded-full bg-black/40 px-2.5 py-1 text-white transition-colors hover:bg-black/60"
          aria-label="閉じる"
        >
          ✕
        </button>

        {loading && (
          <div className="flex h-64 items-center justify-center">
            <Spinner size="lg" />
          </div>
        )}

        {error && (
          <div className="flex h-64 items-center justify-center text-gray-500">
            映画情報の取得に失敗しました
          </div>
        )}

        {movie && !loading && (
          <>
            {/* バックドロップ画像 */}
            {movie.backdrop_path ? (
              <img
                src={`${TMDB_BASE}/w780${movie.backdrop_path}`}
                alt={movie.title}
                className="h-52 w-full object-cover"
              />
            ) : movie.poster_path ? (
              <img
                src={`${TMDB_BASE}/w780${movie.poster_path}`}
                alt={movie.title}
                className="h-52 w-full object-cover object-top"
              />
            ) : (
              <div className="h-52 w-full bg-gray-200" />
            )}

            <div className="p-5">
              {/* タイトル */}
              <h2 className="text-xl font-bold text-gray-900">{movie.title}</h2>
              {movie.original_title !== movie.title && (
                <p className="mt-0.5 text-sm text-gray-400">{movie.original_title}</p>
              )}

              {/* 基本情報 */}
              <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-gray-500">
                {releaseYear && <span>{releaseYear}年</span>}
                {movie.runtime > 0 && <span>{movie.runtime}分</span>}
                <StarRating value={Math.round(movie.vote_average) / 2} readonly />
                <span className="text-xs">({movie.vote_average.toFixed(1)})</span>
              </div>

              {/* ジャンル */}
              {movie.genres.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {movie.genres.map((g) => (
                    <span
                      key={g.id}
                      className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs text-gray-600"
                    >
                      {g.name}
                    </span>
                  ))}
                </div>
              )}

              {/* 配信サービス */}
              {providers.length > 0 && (
                <div className="mt-3">
                  <p className="mb-1 text-xs font-medium text-gray-400">配信中</p>
                  <div className="flex flex-wrap gap-2">
                    {providers.map((p) => (
                      <img
                        key={p.provider_id}
                        src={`${TMDB_BASE}/original${p.logo_path}`}
                        alt={p.provider_name}
                        title={p.provider_name}
                        className="h-8 w-8 rounded-lg"
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* あらすじ */}
              {movie.overview && (
                <div className="mt-4">
                  <p className="mb-1 text-xs font-medium text-gray-400">あらすじ</p>
                  <p className="text-sm leading-relaxed text-gray-700">{movie.overview}</p>
                </div>
              )}

              {/* 予告動画 */}
              {trailer && (
                <div className="mt-4">
                  <p className="mb-2 text-xs font-medium text-gray-400">予告動画</p>
                  <div className="aspect-video overflow-hidden rounded-xl">
                    <iframe
                      src={`https://www.youtube.com/embed/${trailer.key}`}
                      title={trailer.name}
                      className="h-full w-full"
                      allowFullScreen
                      sandbox="allow-scripts allow-same-origin allow-presentation"
                    />
                  </div>
                </div>
              )}

              {/* キャスト */}
              {cast.length > 0 && (
                <div className="mt-4">
                  <p className="mb-2 text-xs font-medium text-gray-400">キャスト</p>
                  <div className="flex gap-3 overflow-x-auto pb-2">
                    {cast.map((c) => (
                      <div key={c.id} className="flex-shrink-0 w-16 text-center">
                        {c.profile_path ? (
                          <img
                            src={`${TMDB_BASE}/w185${c.profile_path}`}
                            alt={c.name}
                            className="mx-auto h-16 w-16 rounded-full object-cover"
                          />
                        ) : (
                          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-gray-200 text-2xl text-gray-400">
                            👤
                          </div>
                        )}
                        <p className="mt-1 text-xs font-medium leading-tight text-gray-800 line-clamp-2">
                          {c.name}
                        </p>
                        <p className="text-xs text-gray-400 line-clamp-1">{c.character}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
