import { Request, Response, NextFunction } from 'express';
import { admin } from '../config/firebase';

// 認証必須：トークンがないか無効なら 401 を返す
export const authRequired = async (req: Request, res: Response, next: NextFunction) => {
  const token = req.headers.authorization?.split('Bearer ')[1];
  if (!token) {
    res.status(401).json({ error: { code: 'UNAUTHORIZED', message: '認証が必要です' } });
    return;
  }
  try {
    const decoded = await admin.auth().verifyIdToken(token);
    req.user = { id: decoded.uid, email: decoded.email ?? '', displayName: decoded.name };
    next();
  } catch {
    res.status(401).json({ error: { code: 'INVALID_TOKEN', message: 'トークンが無効です' } });
  }
};

// 認証任意：トークンがあれば検証してユーザー情報を付与、なければ未ログイン扱いで続行
export const authOptional = async (req: Request, res: Response, next: NextFunction) => {
  const token = req.headers.authorization?.split('Bearer ')[1];
  if (!token) {
    req.user = null;
    return next();
  }
  try {
    const decoded = await admin.auth().verifyIdToken(token);
    req.user = { id: decoded.uid, email: decoded.email ?? '', displayName: decoded.name };
  } catch {
    req.user = null;
  }
  next();
};
