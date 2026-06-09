import type { TmdbMovie, DiscoverParams } from '../integrations/tmdb/tmdbClient';
import { toMovieSummary } from './movieUtils';

export interface GenerateBody {
  availableMinutes: number;
  providerIds: number[];
  genreIds?: number[];
  minRating?: number;
  yearFrom?: number;
  yearTo?: number;
  page?: number;
}

export type PlanType = 'single' | 'double' | 'triple';
export type MovieSummaryResult = ReturnType<typeof toMovieSummary>;
export interface PlanItem {
  type: PlanType;
  movies: MovieSummaryResult[];
  totalMinutes: number;
}

export const buildDiscoverParams = (body: GenerateBody): DiscoverParams => {
  const { availableMinutes, providerIds, genreIds, minRating, yearFrom, yearTo, page } = body;
  return {
    with_watch_providers: providerIds.join('|'),
    watch_region: 'JP',
    'with_runtime.lte': availableMinutes,
    sort_by: 'popularity.desc',
    ...(page && page > 1 && { page }),
    ...(genreIds?.length && { with_genres: genreIds.join('|') }),
    ...(minRating && { 'vote_average.gte': minRating }),
    ...(yearFrom && { 'primary_release_date.gte': `${yearFrom}-01-01` }),
    ...(yearTo && { 'primary_release_date.lte': `${yearTo}-12-31` }),
  };
};

export const sortByPreference = (movies: TmdbMovie[], weightMap: Map<number, number>): TmdbMovie[] =>
  [...movies].sort(
    (a, b) =>
      b.genre_ids.reduce((s, g) => s + (weightMap.get(g) ?? 0), 0) -
      a.genre_ids.reduce((s, g) => s + (weightMap.get(g) ?? 0), 0),
  );

export const buildPlans = (validMovies: TmdbMovie[], availableMinutes: number): PlanItem[] => {
  // 空き時間の 75% を下限とする（例: 5時間なら 225分以上）
  const minMinutes = Math.floor(availableMinutes * 0.75);

  const singlePlans: PlanItem[] = validMovies
    .filter((m) => (m.runtime ?? 0) >= minMinutes)
    .slice(0, 5)
    .map((m) => ({
      type: 'single',
      movies: [toMovieSummary(m)],
      totalMinutes: m.runtime ?? 0,
    }));

  const doublePlans: PlanItem[] = [];
  outer2: for (let i = 0; i < validMovies.length; i++) {
    for (let j = i + 1; j < validMovies.length; j++) {
      const total = (validMovies[i].runtime ?? 0) + (validMovies[j].runtime ?? 0);
      if (total >= minMinutes && total <= availableMinutes) {
        doublePlans.push({
          type: 'double',
          movies: [toMovieSummary(validMovies[i]), toMovieSummary(validMovies[j])],
          totalMinutes: total,
        });
        if (doublePlans.length >= 3) break outer2;
      }
    }
  }

  const triplePlans: PlanItem[] = [];
  outer3: for (let i = 0; i < validMovies.length; i++) {
    for (let j = i + 1; j < validMovies.length; j++) {
      for (let k = j + 1; k < validMovies.length; k++) {
        const total =
          (validMovies[i].runtime ?? 0) +
          (validMovies[j].runtime ?? 0) +
          (validMovies[k].runtime ?? 0);
        if (total >= minMinutes && total <= availableMinutes) {
          triplePlans.push({
            type: 'triple',
            movies: [
              toMovieSummary(validMovies[i]),
              toMovieSummary(validMovies[j]),
              toMovieSummary(validMovies[k]),
            ],
            totalMinutes: total,
          });
          if (triplePlans.length >= 2) break outer3;
        }
      }
    }
  }

  return [...singlePlans, ...doublePlans, ...triplePlans];
};
