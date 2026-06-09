import { Router } from 'express';
import { tmdbClient } from '../../integrations/tmdb/tmdbClient';

const router = Router();

// GET /api/movies/:id
router.get('/:id', async (req, res, next) => {
  try {
    const movieId = Number(req.params.id);
    if (!Number.isInteger(movieId) || movieId <= 0) {
      res.status(400).json({ error: { code: 'INVALID_ID', message: '無効な映画IDです' } });
      return;
    }
    const movie = await tmdbClient.getMovieDetail(movieId);
    res.json({ movie });
  } catch (err) {
    next(err);
  }
});

export { router as moviesRouter };
