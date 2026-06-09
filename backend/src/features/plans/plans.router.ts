import { Router } from 'express';
import { z } from 'zod';
import { authOptional } from '../../middleware/auth';
import { tmdbClient } from '../../integrations/tmdb/tmdbClient';
import { prisma } from '../../lib/prisma';
import { buildDiscoverParams, sortByPreference, buildPlans } from '../../utils/planUtils';

const router = Router();

const CURRENT_YEAR = new Date().getFullYear();

const generateSchema = z
  .object({
    availableMinutes: z.number().int().positive(),
    providerIds: z.array(z.number().int().positive()).min(1).max(50),
    genreIds: z.array(z.number().int().positive()).max(30).optional(),
    minRating: z.number().min(0).max(10).optional(),
    yearFrom: z.number().int().min(1900).max(CURRENT_YEAR).optional(),
    yearTo: z.number().int().min(1900).max(CURRENT_YEAR).optional(),
    page: z.number().int().min(1).max(5).optional(),
  })
  .refine(
    (d) => d.yearFrom == null || d.yearTo == null || d.yearFrom <= d.yearTo,
    { message: 'yearFrom は yearTo 以前の年を指定してください', path: ['yearFrom'] },
  );

router.post('/generate', authOptional, async (req, res, next) => {
  try {
    const body = generateSchema.parse(req.body);
    const { availableMinutes } = body;

    const result = await tmdbClient.discoverMovies(buildDiscoverParams(body));
    let candidates = result.results.slice(0, 20);

    // ログイン中の場合は嗜好順に並び替え + 視聴済みを除外
    if (req.user) {
      const [prefs, watchedHistory] = await Promise.all([
        prisma.genrePreference.findMany({ where: { userId: req.user.id } }),
        prisma.viewHistory.findMany({
          where: { userId: req.user.id, status: 'watched' },
          select: { movieId: true },
        }),
      ]);
      const watchedIds = new Set(watchedHistory.map((h) => h.movieId));
      candidates = candidates.filter((m) => !watchedIds.has(m.id));
      if (prefs.length > 0) {
        const weightMap = new Map(prefs.map((p) => [p.genreId, p.weight]));
        candidates = sortByPreference(candidates, weightMap);
      }
    }

    // discover では runtime が返らないため詳細を個別取得して時間内に収まるか確認する
    // 組み合わせプラン生成のため最大 15 件取得（5 件ずつバッチ）
    const validMovies: typeof candidates = [];
    const BATCH_SIZE = 5;
    const MAX_VALID = 20;
    for (let i = 0; i < candidates.length && validMovies.length < MAX_VALID; i += BATCH_SIZE) {
      const batch = candidates.slice(i, i + BATCH_SIZE);
      const details = await Promise.all(batch.map((m) => tmdbClient.getMovieDetail(m.id)));
      for (const m of details) {
        if ((m.runtime ?? 0) > 0 && (m.runtime ?? 0) <= availableMinutes) {
          validMovies.push(m);
          if (validMovies.length === MAX_VALID) break;
        }
      }
    }

    const plans = buildPlans(validMovies, availableMinutes);
    res.json({ plans, totalResults: result.total_results });
  } catch (err) {
    next(err);
  }
});

export { router as plansRouter };
