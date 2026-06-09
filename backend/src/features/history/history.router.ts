import { Router } from 'express';
import { z } from 'zod';
import { authRequired } from '../../middleware/auth';
import { prisma } from '../../lib/prisma';
import { tmdbClient } from '../../integrations/tmdb/tmdbClient';

const router = Router();

const historySchema = z.object({
  movieId: z.number().int().positive(),
  status: z.enum(['watched', 'to_watch']),
  title: z.string().min(1),
  posterPath: z.string().nullable().optional(),
  runtime: z.number().int().nonnegative().optional(),
  voteAverage: z.number().min(0).max(10).optional(),
  watchedAt: z.string().datetime().optional(), // ISO8601、watched 時のみ
});

// GET /api/history
router.get('/', authRequired, async (req, res, next) => {
  try {
    const status = req.query.status as string | undefined;
    const history = await prisma.viewHistory.findMany({
      where: {
        userId: req.user!.id,
        ...(status === 'watched' || status === 'to_watch' ? { status } : {}),
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ history });
  } catch (err) {
    next(err);
  }
});

// GET /api/history/stats — ジャンル別統計は TMDB 情報が必要なためシンプルな件数統計を返す
router.get('/stats', authRequired, async (req, res, next) => {
  try {
    const userId = req.user!.id;
    const [watchedCount, toWatchCount, ratingAgg] = await Promise.all([
      prisma.viewHistory.count({ where: { userId, status: 'watched' } }),
      prisma.viewHistory.count({ where: { userId, status: 'to_watch' } }),
      prisma.viewHistory.aggregate({
        where: { userId, status: 'watched' },
        _avg: { voteAverage: true },
      }),
    ]);
    res.json({
      stats: {
        watchedCount,
        toWatchCount,
        avgRating: Math.round((ratingAgg._avg.voteAverage ?? 0) * 10) / 10,
      },
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/history — UPSERT
router.post('/', authRequired, async (req, res, next) => {
  try {
    const data = historySchema.parse(req.body);
    const userId = req.user!.id;

    // コレクション情報を取得（キャッシュ済みなら即時返却。失敗しても履歴保存は続行）
    let collectionId: number | null = null;
    let collectionName: string | null = null;
    try {
      const detail = await tmdbClient.getMovieDetail(data.movieId);
      if (detail.belongs_to_collection) {
        collectionId = detail.belongs_to_collection.id;
        collectionName = detail.belongs_to_collection.name;
      }
    } catch {
      // コレクション情報が取れなくても履歴保存は失敗させない
    }

    const history = await prisma.viewHistory.upsert({
      where: { userId_movieId: { userId, movieId: data.movieId } },
      create: {
        userId,
        movieId: data.movieId,
        status: data.status,
        title: data.title,
        posterPath: data.posterPath ?? null,
        runtime: data.runtime ?? 0,
        voteAverage: data.voteAverage ?? 0,
        collectionId,
        collectionName,
        watchedAt: data.status === 'watched' ? (data.watchedAt ? new Date(data.watchedAt) : new Date()) : null,
      },
      update: {
        status: data.status,
        watchedAt: data.status === 'watched' ? (data.watchedAt ? new Date(data.watchedAt) : new Date()) : null,
        // 初回取得に失敗していた場合のみ補完する
        ...(collectionId !== null && { collectionId, collectionName }),
      },
    });
    res.status(201).json({ history });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/history/:movieId
router.delete('/:movieId', authRequired, async (req, res, next) => {
  try {
    const movieId = Number(req.params.movieId);
    if (!Number.isInteger(movieId) || movieId <= 0) {
      res.status(400).json({ error: { code: 'INVALID_ID', message: '無効なIDです' } });
      return;
    }
    const { count } = await prisma.viewHistory.deleteMany({
      where: { userId: req.user!.id, movieId },
    });
    if (count === 0) {
      res.status(404).json({ error: { code: 'NOT_FOUND', message: '視聴履歴が見つかりません' } });
      return;
    }
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

export { router as historyRouter };
