export interface MovieProvider {
  id: number;
  name: string;
  logoPath: string;
}

export interface MovieSummary {
  id: number;
  title: string;
  posterPath: string | null;
  runtime: number;
  voteAverage: number;
  genreIds: number[];
  providers?: MovieProvider[];
}

export interface Plan {
  type: 'single' | 'double' | 'triple';
  movies: MovieSummary[];
  totalMinutes: number;
}

export interface Genre {
  id: number;
  name: string;
}

export interface Provider {
  provider_id: number;
  provider_name: string;
  logo_path: string;
}

export type WatchStatus = 'watched' | 'to_watch';

export interface ViewHistoryItem {
  movieId: number;
  status: WatchStatus;
  title: string;
  posterPath: string | null;
  runtime: number;
  voteAverage: number;
  watchedAt: string | null;
}

export interface HistoryStats {
  watchedCount: number;
  toWatchCount: number;
  avgRating: number;
}
