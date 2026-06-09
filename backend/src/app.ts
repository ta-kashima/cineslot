import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { env } from './config/env';
import { errorHandler } from './middleware/errorHandler';
import { authRouter } from './features/auth/auth.router';
import { mastersRouter } from './features/masters/masters.router';
import { plansRouter } from './features/plans/plans.router';
import { moviesRouter } from './features/movies/movies.router';
import { favoritesRouter } from './features/favorites/favorites.router';
import { preferencesRouter } from './features/preferences/preferences.router';
import { historyRouter } from './features/history/history.router';
import { recommendationsRouter } from './features/recommendations/recommendations.router';

const app = express();

app.use(helmet());
const allowedOrigins = env.ALLOWED_ORIGINS.split(',').map((o) => o.trim());
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS'));
      }
    },
    credentials: true,
  }),
);
app.use(express.json({ limit: '1mb' }));

const limiter = rateLimit({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  max: env.RATE_LIMIT_MAX,
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api/', limiter);

app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));

app.use('/api/auth', authRouter);
app.use('/api/masters', mastersRouter);
app.use('/api/plans', plansRouter);
app.use('/api/movies', moviesRouter);
app.use('/api/favorites', favoritesRouter);
app.use('/api/preferences', preferencesRouter);
app.use('/api/history', historyRouter);
app.use('/api/recommendations', recommendationsRouter);

app.use(errorHandler);

export { app };
