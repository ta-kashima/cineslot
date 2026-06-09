import { describe, it, expect } from 'vitest';
import { buildDiscoverParams, sortByPreference, buildPlans } from '../utils/planUtils';

const makeMovie = (id: number, runtime: number, genreIds: number[] = [], voteAverage = 7.0) => ({
  id,
  title: `Movie ${id}`,
  original_title: `Movie ${id}`,
  poster_path: null as string | null,
  backdrop_path: null as string | null,
  overview: '',
  release_date: '2023-01-01',
  vote_average: voteAverage,
  vote_count: 100,
  genre_ids: genreIds,
  runtime,
});

// ─── buildDiscoverParams ───────────────────────────────────────────────────

describe('buildDiscoverParams', () => {
  it('必須フィールドが正しくマッピングされる', () => {
    const params = buildDiscoverParams({ availableMinutes: 120, providerIds: [8, 9] });
    expect(params.with_watch_providers).toBe('8|9');
    expect(params['with_runtime.lte']).toBe(120);
    expect(params.watch_region).toBe('JP');
    expect(params.sort_by).toBe('popularity.desc');
  });

  it('genreIds が指定されたとき with_genres に | 区切りでセットされる', () => {
    const params = buildDiscoverParams({
      availableMinutes: 120,
      providerIds: [8],
      genreIds: [28, 12],
    });
    expect(params.with_genres).toBe('28|12');
  });

  it('genreIds が未指定のとき with_genres が含まれない', () => {
    const params = buildDiscoverParams({ availableMinutes: 120, providerIds: [8] });
    expect(params.with_genres).toBeUndefined();
  });

  it('genreIds が空配列のとき with_genres が含まれない', () => {
    const params = buildDiscoverParams({ availableMinutes: 120, providerIds: [8], genreIds: [] });
    expect(params.with_genres).toBeUndefined();
  });

  it('minRating が指定されたとき vote_average.gte にセットされる', () => {
    const params = buildDiscoverParams({ availableMinutes: 120, providerIds: [8], minRating: 7 });
    expect(params['vote_average.gte']).toBe(7);
  });

  it('yearFrom / yearTo が日付文字列に変換される', () => {
    const params = buildDiscoverParams({
      availableMinutes: 120,
      providerIds: [8],
      yearFrom: 2000,
      yearTo: 2020,
    });
    expect(params['primary_release_date.gte']).toBe('2000-01-01');
    expect(params['primary_release_date.lte']).toBe('2020-12-31');
  });

  it('yearFrom のみ指定したとき lte は含まれない', () => {
    const params = buildDiscoverParams({ availableMinutes: 120, providerIds: [8], yearFrom: 2000 });
    expect(params['primary_release_date.gte']).toBe('2000-01-01');
    expect(params['primary_release_date.lte']).toBeUndefined();
  });

  it('page が未指定のとき page が含まれない', () => {
    const params = buildDiscoverParams({ availableMinutes: 120, providerIds: [8] });
    expect(params.page).toBeUndefined();
  });

  it('page=1 のとき page が含まれない（デフォルトページのため省略）', () => {
    const params = buildDiscoverParams({ availableMinutes: 120, providerIds: [8], page: 1 });
    expect(params.page).toBeUndefined();
  });

  it('page=2 のとき page に 2 がセットされる（シャッフル）', () => {
    const params = buildDiscoverParams({ availableMinutes: 120, providerIds: [8], page: 2 });
    expect(params.page).toBe(2);
  });

  it('page=5 のとき page に 5 がセットされる（最大ページ）', () => {
    const params = buildDiscoverParams({ availableMinutes: 120, providerIds: [8], page: 5 });
    expect(params.page).toBe(5);
  });
});

// ─── sortByPreference ─────────────────────────────────────────────────────

describe('sortByPreference', () => {
  it('weight の合計が高い映画を先頭に並べる', () => {
    const movies = [
      makeMovie(1, 90, [99]),   // weight なし → 0
      makeMovie(2, 90, [28]),   // weight=2 → 2
      makeMovie(3, 90, [12]),   // weight=1 → 1
    ];
    const weightMap = new Map([[28, 2], [12, 1]]);
    const sorted = sortByPreference(movies, weightMap);
    expect(sorted.map((m) => m.id)).toEqual([2, 3, 1]);
  });

  it('複数ジャンルの weight を合算する', () => {
    const movies = [
      makeMovie(1, 90, [28]),        // 2
      makeMovie(2, 90, [28, 12]),    // 2+1=3
    ];
    const weightMap = new Map([[28, 2], [12, 1]]);
    const sorted = sortByPreference(movies, weightMap);
    expect(sorted[0].id).toBe(2);
  });

  it('元の配列を変更しない（純粋関数）', () => {
    const movies = [makeMovie(1, 90, [28]), makeMovie(2, 90, [12])];
    const copy = movies.map((m) => m.id);
    sortByPreference(movies, new Map([[28, 1]]));
    expect(movies.map((m) => m.id)).toEqual(copy);
  });

  it('空配列のとき空配列を返す', () => {
    expect(sortByPreference([], new Map())).toEqual([]);
  });
});

// ─── buildPlans ──────────────────────────────────────────────────────────

describe('buildPlans', () => {
  it('映画が 0 件のとき空配列を返す', () => {
    expect(buildPlans([], 180)).toHaveLength(0);
  });

  it('1本プランを最大 5 件返す', () => {
    // availableMinutes=180 → 下限135分。runtime=150 は下限を満たす
    const movies = [1, 2, 3, 4, 5, 6].map((id) => makeMovie(id, 150));
    const plans = buildPlans(movies, 180);
    const single = plans.filter((p) => p.type === 'single');
    expect(single).toHaveLength(5);
  });

  it('1本プランが 5 件未満でも上限を超えない', () => {
    // availableMinutes=180 → 下限135分。150,140 ともに下限を満たす
    const movies = [makeMovie(1, 150), makeMovie(2, 140)];
    const plans = buildPlans(movies, 180);
    expect(plans.filter((p) => p.type === 'single')).toHaveLength(2);
  });

  it('2本プランの合計が availableMinutes 以内', () => {
    const movies = [1, 2, 3, 4].map((id) => makeMovie(id, 90));
    const plans = buildPlans(movies, 200);
    plans
      .filter((p) => p.type === 'double')
      .forEach((p) => expect(p.totalMinutes).toBeLessThanOrEqual(200));
  });

  it('2本プランを最大 3 件返す', () => {
    // availableMinutes=180 → 下限135分。75+75=150 は [135, 180] に収まる
    const movies = Array.from({ length: 10 }, (_, i) => makeMovie(i + 1, 75));
    const plans = buildPlans(movies, 180);
    expect(plans.filter((p) => p.type === 'double')).toHaveLength(3);
  });

  it('3本プランの合計が availableMinutes 以内', () => {
    // availableMinutes=300 → 下限225分。80+80+80=240 は [225, 300] に収まる
    const movies = Array.from({ length: 6 }, (_, i) => makeMovie(i + 1, 80));
    const plans = buildPlans(movies, 300);
    plans
      .filter((p) => p.type === 'triple')
      .forEach((p) => expect(p.totalMinutes).toBeLessThanOrEqual(300));
  });

  it('3本プランを最大 2 件返す', () => {
    // availableMinutes=300 → 下限225分。80+80+80=240 は [225, 300] に収まる
    const movies = Array.from({ length: 10 }, (_, i) => makeMovie(i + 1, 80));
    const plans = buildPlans(movies, 300);
    expect(plans.filter((p) => p.type === 'triple')).toHaveLength(2);
  });

  it('時間内に収まる 2 本の組み合わせがないとき double を返さない', () => {
    const movies = [makeMovie(1, 100), makeMovie(2, 110)];
    const plans = buildPlans(movies, 100);
    expect(plans.filter((p) => p.type === 'double')).toHaveLength(0);
  });

  it('時間内に収まる 3 本の組み合わせがないとき triple を返さない', () => {
    const movies = [makeMovie(1, 80), makeMovie(2, 80), makeMovie(3, 80)];
    const plans = buildPlans(movies, 200); // 80+80+80=240 > 200
    expect(plans.filter((p) => p.type === 'triple')).toHaveLength(0);
  });

  it('各プランに movies 配列と totalMinutes が含まれる', () => {
    const movies = [makeMovie(1, 90), makeMovie(2, 80), makeMovie(3, 70)];
    const plans = buildPlans(movies, 300);
    plans.forEach((plan) => {
      expect(Array.isArray(plan.movies)).toBe(true);
      expect(plan.totalMinutes).toBeGreaterThan(0);
    });
  });

  it('1本プランは movies が 1 件、2本は 2 件、3本は 3 件', () => {
    // availableMinutes=300 → 下限225分
    // single: runtime=240 (240 ∈ [225, 300])
    // double: runtime=120 → 120+120=240 ∈ [225, 300]
    // triple: runtime=80  → 80+80+80=240 ∈ [225, 300] (80*2=160<225 なので single・double は通らない)
    const movies = [
      makeMovie(1, 240),
      makeMovie(2, 120), makeMovie(3, 120), makeMovie(4, 120),
      makeMovie(5, 80),  makeMovie(6, 80),  makeMovie(7, 80),
    ];
    const plans = buildPlans(movies, 300);
    plans.filter((p) => p.type === 'single').forEach((p) => expect(p.movies).toHaveLength(1));
    plans.filter((p) => p.type === 'double').forEach((p) => expect(p.movies).toHaveLength(2));
    plans.filter((p) => p.type === 'triple').forEach((p) => expect(p.movies).toHaveLength(3));
  });

  // ─── 下限（75%）の検証 ────────────────────────────────────────────────────

  it('runtime が下限未満の 1 本は single プランに含まれない', () => {
    // availableMinutes=200 → 下限150分。runtime=100 < 150 → 除外される
    const movies = [makeMovie(1, 100)];
    expect(buildPlans(movies, 200).filter((p) => p.type === 'single')).toHaveLength(0);
  });

  it('合計が下限未満の 2 本の組み合わせは double に含まれない', () => {
    // availableMinutes=200 → 下限150分。70+70=140 < 150 → 除外される
    const movies = [makeMovie(1, 70), makeMovie(2, 70)];
    expect(buildPlans(movies, 200).filter((p) => p.type === 'double')).toHaveLength(0);
  });

  it('合計が下限未満の 3 本の組み合わせは triple に含まれない', () => {
    // availableMinutes=300 → 下限225分。70+70+70=210 < 225 → 除外される
    const movies = [makeMovie(1, 70), makeMovie(2, 70), makeMovie(3, 70)];
    expect(buildPlans(movies, 300).filter((p) => p.type === 'triple')).toHaveLength(0);
  });
});
