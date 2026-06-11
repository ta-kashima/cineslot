import { z } from 'zod';

const envSchema = z.object({
  PORT: z.coerce.number().default(3001),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  DATABASE_URL: z.string().min(1),                                          // PostgreSQL 接続文字列
  TMDB_READ_ACCESS_TOKEN: z.string().min(1),                                // TMDB API v4 読み取り専用トークン
  TMDB_IMAGE_BASE_URL: z.string().default('https://image.tmdb.org/t/p'),   // 画像 URL のベース（サイズ指定はクライアント側で付加）
  COGNITO_USER_POOL_ID: z.string().min(1),                                  // 例: ap-northeast-1_XXXXXXXXX
  COGNITO_CLIENT_ID: z.string().min(1),                                     // アプリクライアント ID（SPA・シークレット無し）
  ALLOWED_ORIGINS: z.string().default('http://localhost:5173'),             // カンマ区切りで複数指定可
  RATE_LIMIT_WINDOW_MS: z.coerce.number().default(60000),                   // レート制限の計測ウィンドウ（ms）
  RATE_LIMIT_MAX: z.coerce.number().default(60),                            // ウィンドウ内の最大リクエスト数
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  console.error('Invalid environment variables:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
