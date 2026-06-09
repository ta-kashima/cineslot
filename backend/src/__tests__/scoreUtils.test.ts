import { describe, it, expect } from 'vitest';
import { calcScore } from '../utils/scoreUtils';

const baseMovie = {
  id: 1,
  title: 'Test',
  original_title: 'Test',
  poster_path: null as string | null,
  backdrop_path: null as string | null,
  overview: '',
  release_date: '2023-01-01',
  vote_average: 8.0,
  vote_count: 100,
  genre_ids: [28, 12],
};

describe('calcScore', () => {
  it('ratingScore * 0.4 + preferenceScore * 0.6 で合算する', () => {
    const weightMap = new Map([[28, 2], [12, 1]]);
    // ratingScore = 8.0 / 10 = 0.8
    // preferenceScore = 2 + 1 = 3
    // score = 0.8 * 0.4 + 3 * 0.6 = 0.32 + 1.8 = 2.12
    expect(calcScore(baseMovie, weightMap)).toBeCloseTo(2.12);
  });

  it('weightMap が空のとき評価スコアのみ加算される', () => {
    const emptyMap = new Map<number, number>();
    // ratingScore = 0.8, preferenceScore = 0
    // score = 0.8 * 0.4 = 0.32
    expect(calcScore(baseMovie, emptyMap)).toBeCloseTo(0.32);
  });

  it('高評価の映画は低評価より高スコアになる', () => {
    const highRating = { ...baseMovie, vote_average: 10.0 };
    const lowRating  = { ...baseMovie, vote_average: 2.0 };
    const emptyMap = new Map<number, number>();
    expect(calcScore(highRating, emptyMap)).toBeGreaterThan(calcScore(lowRating, emptyMap));
  });

  it('負の weight を持つジャンルはスコアを下げる', () => {
    const positiveMap = new Map([[28, 2]]);
    const negativeMap = new Map([[28, -2]]);
    expect(calcScore(baseMovie, positiveMap)).toBeGreaterThan(calcScore(baseMovie, negativeMap));
  });

  it('genre_ids が空のとき嗜好スコアは 0', () => {
    const noGenreMovie = { ...baseMovie, genre_ids: [] };
    const weightMap = new Map([[28, 2]]);
    // score = (8.0/10) * 0.4 + 0 * 0.6 = 0.32
    expect(calcScore(noGenreMovie, weightMap)).toBeCloseTo(0.32);
  });

  it('マッチしないジャンルの weight は無視される', () => {
    const weightMap = new Map([[99, 5]]); // genre_ids に含まれない
    const emptyMap = new Map<number, number>();
    expect(calcScore(baseMovie, weightMap)).toBeCloseTo(calcScore(baseMovie, emptyMap));
  });
});
