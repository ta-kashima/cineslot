import { useState } from 'react';
import { useFavorites } from '../../shared/hooks/useFavorites';
import { MovieCard } from '../../shared/components/MovieCard';
import { Spinner } from '../../shared/components/Spinner';
import { ErrorMessage } from '../../shared/components/ErrorMessage';
import { MovieDetailModal } from '../movie/MovieDetailModal';
import { Link } from 'react-router-dom';

export const FavoritesPage = () => {
  const { favorites, favoriteIds, loading, toggle } = useFavorites();
  const [selectedMovieId, setSelectedMovieId] = useState<number | null>(null);

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <main className="mx-auto max-w-3xl p-6">
      {selectedMovieId && (
        <MovieDetailModal
          movieId={selectedMovieId}
          onClose={() => setSelectedMovieId(null)}
        />
      )}
      <h1 className="mb-6 text-2xl font-bold">お気に入り</h1>

      {favorites.length === 0 ? (
        <div className="py-16 text-center text-gray-500">
          <p className="mb-4">お気に入りに登録した映画はまだありません</p>
          <Link to="/" className="text-primary hover:underline">
            映画を探す →
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
          {favorites.map((fav) => (
            <MovieCard
              key={fav.movieId}
              movie={{
                id: fav.movieId,
                title: fav.title,
                posterPath: fav.posterPath,
                runtime: fav.runtime,
                voteAverage: fav.voteAverage,
                genreIds: [],
              }}
              isFavorite={favoriteIds.has(fav.movieId)}
              onToggleFavorite={() => toggle(fav)}
              onClick={() => setSelectedMovieId(fav.movieId)}
            />
          ))}
        </div>
      )}
    </main>
  );
};
