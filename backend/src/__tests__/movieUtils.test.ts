import { describe, it, expect } from 'vitest';
import { toMovieSummary } from '../utils/movieUtils';

const baseMovie = {
  id: 1,
  title: 'Test Movie',
  original_title: 'Test Movie Original',
  poster_path: '/poster.jpg' as string | null,
  backdrop_path: '/backdrop.jpg' as string | null,
  overview: 'Test overview',
  release_date: '2023-01-01',
  vote_average: 7.55,
  vote_count: 1000,
  genre_ids: [28, 12],
  runtime: 120,
};

describe('toMovieSummary', () => {
  it('基本フィールドを正しく変換する', () => {
    const result = toMovieSummary(baseMovie);
    expect(result.id).toBe(1);
    expect(result.title).toBe('Test Movie');
    expect(result.posterPath).toBe('/poster.jpg');
    expect(result.runtime).toBe(120);
    expect(result.genreIds).toEqual([28, 12]);
  });

  it('voteAverage を小数点第1位に丸める', () => {
    const result = toMovieSummary(baseMovie);
    expect(result.voteAverage).toBe(7.6); // Math.round(7.55 * 10) / 10
  });

  it('端数の丸めが正しい（7.04 → 7.0）', () => {
    const movie = { ...baseMovie, vote_average: 7.04 };
    expect(toMovieSummary(movie).voteAverage).toBe(7.0);
  });

  it('poster_path が null のとき posterPath は null', () => {
    const movie = { ...baseMovie, poster_path: null };
    expect(toMovieSummary(movie).posterPath).toBeNull();
  });

  it('runtime が undefined のとき 0 を返す', () => {
    const movie = { ...baseMovie, runtime: undefined };
    expect(toMovieSummary(movie).runtime).toBe(0);
  });

  it('watch/providers がないとき providers は空配列', () => {
    expect(toMovieSummary(baseMovie).providers).toEqual([]);
  });

  it('JP flatrate プロバイダーを正しくマッピングする', () => {
    const movie = {
      ...baseMovie,
      'watch/providers': {
        results: {
          JP: {
            flatrate: [
              { provider_id: 8, provider_name: 'Netflix', logo_path: '/netflix.png' },
              { provider_id: 9, provider_name: 'Amazon', logo_path: '/amazon.png' },
            ],
          },
        },
      },
    };
    const result = toMovieSummary(movie);
    expect(result.providers).toHaveLength(2);
    expect(result.providers![0]).toEqual({ id: 8, name: 'Netflix', logoPath: '/netflix.png' });
    expect(result.providers![1]).toEqual({ id: 9, name: 'Amazon', logoPath: '/amazon.png' });
  });

  it('JP キーがないとき providers は空配列', () => {
    const movie = { ...baseMovie, 'watch/providers': { results: {} } };
    expect(toMovieSummary(movie).providers).toEqual([]);
  });
});
