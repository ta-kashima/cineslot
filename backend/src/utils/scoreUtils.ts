import type { TmdbMovie } from '../integrations/tmdb/tmdbClient';

export const calcScore = (movie: TmdbMovie, weightMap: Map<number, number>): number => {
  const ratingScore = movie.vote_average / 10;
  const preferenceScore = movie.genre_ids.reduce((sum, gId) => sum + (weightMap.get(gId) ?? 0), 0);
  return ratingScore * 0.4 + preferenceScore * 0.6;
};
