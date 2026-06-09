import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';

// アプリ内で意図的に throw するエラーの基底クラス
export class AppError extends Error {
  constructor(
    public code: string,
    public message: string,
    public statusCode: number = 500,
  ) {
    super(message);
  }
}

// TMDB など外部 API の失敗を表すエラー（502 で返す）
export class ExternalApiError extends AppError {
  constructor(message: string, public upstreamStatus?: number) {
    super('EXTERNAL_API_ERROR', message, 502);
  }
}

export const errorHandler = (err: Error, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof ZodError) {
    res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: err.errors[0]?.message ?? 'バリデーションエラー' } });
    return;
  }
  if (err instanceof AppError) {
    res.status(err.statusCode).json({ error: { code: err.code, message: err.message } });
    return;
  }
  // 予期しないエラー：本番では詳細を隠してログのみ出力
  if (process.env.NODE_ENV === 'development') {
    console.error(err);
  } else {
    console.error('Internal Server Error:', err.name);
  }
  res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'サーバーエラーが発生しました' } });
};
