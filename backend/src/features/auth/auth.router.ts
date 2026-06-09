import { Router } from 'express';
import { authRequired } from '../../middleware/auth';
import { prisma } from '../../lib/prisma';

const router = Router();

// GET /api/auth/me — IDトークン検証 + ユーザーUPSERT
router.get('/me', authRequired, async (req, res, next) => {
  try {
    const { id, email, displayName } = req.user!;
    const user = await prisma.user.upsert({
      where: { id },
      create: { id, email, displayName },
      update: { email, displayName },
    });
    res.json({ user });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/logout — ログアウト通知（任意）
router.post('/logout', authRequired, (_req, res) => {
  res.json({ message: 'logged out' });
});

export { router as authRouter };
