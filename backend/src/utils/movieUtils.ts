import type { TmdbMovie } from '../integrations/tmdb/tmdbClient';

export const toMovieSummary = (m: TmdbMovie) => ({
  id: m.id,
  title: m.title,
  posterPath: m.poster_path,
  runtime: m.runtime ?? 0,
  voteAverage: Math.round(m.vote_average * 10) / 10,
  genreIds: m.genre_ids,
  providers: m['watch/providers']?.results?.JP?.flatrate?.map((p) => ({
    id: p.provider_id,
    name: p.provider_name,
    logoPath: p.logo_path,
  })) ?? [],
});
