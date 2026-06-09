import { Router } from 'express';
import { authRequired } from '../../middleware/auth';
import { prisma } from '../../lib/prisma';
import { tmdbClient, type TmdbMovie } from '../../integrations/tmdb/tmdbClient';
import { toMovieSummary } from '../../utils/movieUtils';
import { calcScore } from '../../utils/scoreUtils';

const router = Router();

// GET /api/recommendations
// シリーズ続編を優先し、次に嗜好ジャンル × スコア順で最大 10 件返す
router.get('/', authRequired, async (req, res, next) => {
  try {
    const userId = req.user!.id;

    // ユーザーの嗜好・視聴済み ID・コレクション履歴を並列取得
    const [prefs, watchedHistory, collectionHistory] = await Promise.all([
      prisma.genrePreference.findMany({ where: { userId } }),
      prisma.viewHistory.findMany({ where: { userId, status: 'watched' }, select: { movieId: true } }),
      prisma.viewHistory.findMany({
        where: { userId, status: 'watched', collectionId: { not: null } },
        select: { collectionId: true, movieId: true },
      }),
    ]);

    const weightMap = new Map(prefs.map((p) => [p.genreId, p.weight]));
    const watchedIds = new Set(watchedHistory.map((h) => h.movieId));

    // シリーズ続編を特定：各コレクションの次の未視聴作品を取得
    const uniqueCollectionIds = [...new Set(collectionHistory.map((h) => h.collectionId!))];
    const collectionResults = await Promise.allSettled(
      uniqueCollectionIds.map((id) => tmdbClient.getCollection(id)),
    );

    const nextMovieIds: number[] = [];
    collectionResults.forEach((result, idx) => {
      if (result.status === 'rejected') return;
      const collection = result.value;
      const watchedInCollection = new Set(
        collectionHistory
          .filter((h) => h.collectionId === uniqueCollectionIds[idx])
          .map((h) => h.movieId),
      );
      const nextPart = [...collection.parts]
        .sort((a, b) => a.release_date.localeCompare(b.release_date))
        .find((m) => !watchedInCollection.has(m.id) && !watchedIds.has(m.id));
      if (nextPart) nextMovieIds.push(nextPart.id);
    });

    // 続編の詳細を並列取得（キャッシュ済みなら即時返却）
    const seriesMovies = (
      await Promise.allSettled(nextMovieIds.map((id) => tmdbClient.getMovieDetail(id)))
    )
      .filter((r): r is PromiseFulfilledResult<TmdbMovie> => r.status === 'fulfilled')
      .map((r) => r.value);

    const seriesMovieIds = new Set(seriesMovies.map((m) => m.id));

    // 好みのジャンル（weight > 0）で discover。なければ人気順でフォールバック
    const likedGenreIds = prefs.filter((p) => p.weight > 0).map((p) => p.genreId);
    const discoverParams = likedGenreIds.length > 0
      ? { with_genres: likedGenreIds.join('|'), sort_by: 'popularity.desc' as const }
      : { sort_by: 'popularity.desc' as const };

    const result = await tmdbClient.discoverMovies({ watch_region: 'JP', ...discoverParams });

    // 視聴済み・続編済みを除外 → スコア降順 → 続編の枠を残した件数に絞る
    const regularCandidatesRaw = result.results
      .filter((m) => !watchedIds.has(m.id) && !seriesMovieIds.has(m.id))
      .sort((a, b) => calcScore(b, weightMap) - calcScore(a, weightMap))
      .slice(0, 10 - seriesMovies.length);

    // discover レスポンスには runtime が含まれないため詳細を並列取得する
    const regularCandidates = (
      await Promise.allSettled(regularCandidatesRaw.map((m) => tmdbClient.getMovieDetail(m.id)))
    )
      .filter((r): r is PromiseFulfilledResult<TmdbMovie> => r.status === 'fulfilled')
      .map((r) => r.value);

    const recommendations = [...seriesMovies, ...regularCandidates];

    res.json({ recommendations: recommendations.map(toMovieSummary) });
  } catch (err) {
    next(err);
  }
});

export { router as recommendationsRouter };
