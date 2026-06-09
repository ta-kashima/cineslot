import { Router } from 'express';
import { z } from 'zod';
import { authRequired } from '../../middleware/auth';
import { prisma } from '../../lib/prisma';

const router = Router();

// GET /api/preferences
router.get('/', authRequired, async (req, res, next) => {
  try {
    const genres = await prisma.genrePreference.findMany({
      where: { userId: req.user!.id },
    });
    res.json({ genres });
  } catch (err) {
    next(err);
  }
});

// PUT /api/preferences
router.put('/', authRequired, async (req, res, next) => {
  try {
    const schema = z.object({
      genres: z
        .array(z.object({ genreId: z.number().int().positive(), weight: z.number().int().min(-2).max(2) }))
        .max(30)
        .optional(),
    });
    const { genres } = schema.parse(req.body);
    const userId = req.user!.id;

    if (genres) {
      await Promise.all(
        genres.map((g) =>
          prisma.genrePreference.upsert({
            where: { userId_genreId: { userId, genreId: g.genreId } },
            create: { userId, genreId: g.genreId, weight: g.weight },
            update: { weight: g.weight },
          }),
        ),
      );
    }
    res.json({ message: '保存しました' });
  } catch (err) {
    next(err);
  }
});

export { router as preferencesRouter };
