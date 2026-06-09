import axios, { AxiosInstance } from 'axios';
import NodeCache from 'node-cache';
import { env } from '../../config/env';
import { ExternalApiError } from '../../middleware/errorHandler';

export interface DiscoverParams {
  with_watch_providers?: string;
  watch_region?: string;
  with_genres?: string;
  'vote_average.gte'?: number;
  'primary_release_date.gte'?: string;
  'primary_release_date.lte'?: string;
  'with_runtime.lte'?: number;
  sort_by?: string;
  page?: number;
  language?: string;
}

export interface TmdbWatchProvider {
  provider_id: number;
  provider_name: string;
  logo_path: string;
}

export interface TmdbCastMember {
  id: number;
  name: string;
  character: string;
  profile_path: string | null;
  order: number;
}

export interface TmdbVideo {
  id: string;
  key: string;
  name: string;
  site: string;
  type: string;
}

export interface TmdbMovie {
  id: number;
  title: string;
  original_title: string;
  poster_path: string | null;
  backdrop_path: string | null;
  overview: string;
  release_date: string;
  vote_average: number;
  vote_count: number;
  genre_ids: number[];
  genres?: { id: number; name: string }[];
  runtime?: number;
  belongs_to_collection?: { id: number; name: string; poster_path: string | null } | null;
  'watch/providers'?: {
    results?: {
      JP?: {
        flatrate?: TmdbWatchProvider[];
      };
    };
  };
  credits?: {
    cast: TmdbCastMember[];
  };
  videos?: {
    results: TmdbVideo[];
  };
}

export interface TmdbCollectionPart {
  id: number;
  title: string;
  release_date: string;
  poster_path: string | null;
}

export interface TmdbCollection {
  id: number;
  name: string;
  parts: TmdbCollectionPart[];
}

export interface DiscoverResponse {
  results: TmdbMovie[];
  total_results: number;
  total_pages: number;
  page: number;
}

class TmdbClient {
  private http: AxiosInstance;
  // stdTTL: キャッシュのデフォルト有効期限（秒）。各 set() で個別上書き可能
  private cache: NodeCache;

  constructor() {
    this.http = axios.create({
      baseURL: 'https://api.themoviedb.org/3',
      timeout: 8000,
      headers: {
        Authorization: `Bearer ${env.TMDB_READ_ACCESS_TOKEN}`,
      },
    });
    this.cache = new NodeCache({ stdTTL: 3600, checkperiod: 600 });

    this.http.interceptors.response.use(null, async (error) => {
      // エラーオブジェクトにトークンが残らないよう削除してからリトライ・再スロー
      if (error.config?.headers) {
        delete error.config.headers['Authorization'];
      }
      if (error.response?.status === 429) {
        // 指数バックオフで最大 3 回リトライ（300ms → 600ms → 1200ms）
        const retries = error.config._retries ?? 0;
        if (retries < 3) {
          error.config._retries = retries + 1;
          const wait = 300 * Math.pow(2, retries);
          await new Promise((r) => setTimeout(r, wait));
          return this.http.request(error.config);
        }
      }
      throw new ExternalApiError('TMDB API error', error.response?.status);
    });
  }

  async discoverMovies(params: DiscoverParams): Promise<DiscoverResponse> {
    const cacheKey = `discover:${JSON.stringify(params)}`;
    const cached = this.cache.get<DiscoverResponse>(cacheKey);
    if (cached) return cached;
    const { data } = await this.http.get<DiscoverResponse>('/discover/movie', {
      params: { language: 'ja-JP', ...params },
    });
    // 検索結果は 5 分キャッシュ（リアルタイム性より API 節約を優先）
    this.cache.set(cacheKey, data, 300);
    return data;
  }

  async getMovieDetail(movieId: number): Promise<TmdbMovie> {
    const cacheKey = `movie:${movieId}`;
    const cached = this.cache.get<TmdbMovie>(cacheKey);
    if (cached) return cached;
    const { data } = await this.http.get<TmdbMovie>(`/movie/${movieId}`, {
      // watch/providers で配信サービス情報も一括取得
      params: { language: 'ja-JP', append_to_response: 'watch/providers,credits,videos' },
    });
    this.cache.set(cacheKey, data, 3600);
    return data;
  }

  async getGenres(): Promise<{ id: number; name: string }[]> {
    const cacheKey = 'genres';
    const cached = this.cache.get<{ id: number; name: string }[]>(cacheKey);
    if (cached) return cached;
    const { data } = await this.http.get<{ genres: { id: number; name: string }[] }>(
      '/genre/movie/list',
      { params: { language: 'ja-JP' } },
    );
    // ジャンル・プロバイダーは変動が少ないため 24 時間キャッシュ
    this.cache.set(cacheKey, data.genres, 86400);
    return data.genres;
  }

  async getCollection(collectionId: number): Promise<TmdbCollection> {
    const cacheKey = `collection:${collectionId}`;
    const cached = this.cache.get<TmdbCollection>(cacheKey);
    if (cached) return cached;
    const { data } = await this.http.get<TmdbCollection>(`/collection/${collectionId}`, {
      params: { language: 'ja-JP' },
    });
    this.cache.set(cacheKey, data, 3600);
    return data;
  }

  async getWatchProviders(): Promise<{ provider_id: number; provider_name: string; logo_path: string }[]> {
    const cacheKey = 'providers';
    const cached = this.cache.get<{ provider_id: number; provider_name: string; logo_path: string }[]>(cacheKey);
    if (cached) return cached;
    const { data } = await this.http.get<{
      results: { provider_id: number; provider_name: string; logo_path: string }[];
    }>('/watch/providers/movie', { params: { language: 'ja-JP', watch_region: 'JP' } });
    this.cache.set(cacheKey, data.results, 86400);
    return data.results;
  }
}

export const tmdbClient = new TmdbClient();
