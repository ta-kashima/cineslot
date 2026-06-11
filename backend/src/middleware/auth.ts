import { Request, Response, NextFunction } from 'express';
import { idTokenVerifier } from '../config/cognito';

// Cognito の IDトークンを検証し、req.user を組み立てる共通処理
const verify = async (token: string) => {
  const payload = await idTokenVerifier.verify(token);
  return {
    id: payload.sub,
    email: (payload.email as string | undefined) ?? '',
    displayName: payload.name as string | undefined,
  };
};

// 認証必須：トークンがないか無効なら 401 を返す
export const authRequired = async (req: Request, res: Response, next: NextFunction) => {
  const token = req.headers.authorization?.split('Bearer ')[1];
  if (!token) {
    res.status(401).json({ error: { code: 'UNAUTHORIZED', message: '認証が必要です' } });
    return;
  }
  try {
    req.user = await verify(token);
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
    req.user = await verify(token);
  } catch {
    req.user = null;
  }
  next();
};
