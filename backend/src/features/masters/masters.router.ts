import { Router } from 'express';
import { tmdbClient } from '../../integrations/tmdb/tmdbClient';

const router = Router();

// GET /api/masters/genres
router.get('/genres', async (_req, res, next) => {
  try {
    const genres = await tmdbClient.getGenres();
    res.json({ genres });
  } catch (err) {
    next(err);
  }
});

// GET /api/masters/providers
router.get('/providers', async (_req, res, next) => {
  try {
    const providers = await tmdbClient.getWatchProviders();
    res.json({ providers });
  } catch (err) {
    next(err);
  }
});

export { router as mastersRouter };
