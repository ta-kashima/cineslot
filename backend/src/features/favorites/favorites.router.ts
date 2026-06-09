import { Router } from 'express';
import { z } from 'zod';
import { authRequired } from '../../middleware/auth';
import { prisma } from '../../lib/prisma';

const router = Router();

const favoriteSchema = z.object({
  movieId: z.number().int().positive(),
  title: z.string().min(1),
  posterPath: z.string().nullable().optional(),
  runtime: z.number().int().nonnegative().optional(),
  voteAverage: z.number().min(0).max(10).optional(),
});

// GET /api/favorites
router.get('/', authRequired, async (req, res, next) => {
  try {
    const favorites = await prisma.favorite.findMany({
      where: { userId: req.user!.id },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ favorites });
  } catch (err) {
    next(err);
  }
});

// POST /api/favorites
router.post('/', authRequired, async (req, res, next) => {
  try {
    const data = favoriteSchema.parse(req.body);
    const favorite = await prisma.favorite.upsert({
      where: { userId_movieId: { userId: req.user!.id, movieId: data.movieId } },
      create: {
        userId: req.user!.id,
        movieId: data.movieId,
        title: data.title,
        posterPath: data.posterPath ?? null,
        runtime: data.runtime ?? 0,
        voteAverage: data.voteAverage ?? 0,
      },
      update: {},
    });
    res.status(201).json({ favorite });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/favorites/:movieId
router.delete('/:movieId', authRequired, async (req, res, next) => {
  try {
    const movieId = Number(req.params.movieId);
    if (!Number.isInteger(movieId) || movieId <= 0) {
      res.status(400).json({ error: { code: 'INVALID_ID', message: '無効なIDです' } });
      return;
    }
    const { count } = await prisma.favorite.deleteMany({
      where: { userId: req.user!.id, movieId },
    });
    if (count === 0) {
      res.status(404).json({ error: { code: 'NOT_FOUND', message: 'お気に入りが見つかりません' } });
      return;
    }
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

export { router as favoritesRouter };
