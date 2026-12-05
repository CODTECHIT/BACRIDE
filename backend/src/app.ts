import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import { env } from './config/env.js';
import { prisma } from './config/prisma.js';
import { redis } from './config/redis.js';
import { errorHandler } from './middleware/errorHandler.js';
import { authRouter } from './modules/auth/auth.routes.js';
import { placesRouter } from './modules/places/places.routes.js';
import { ridesRouter } from './modules/rides/rides.routes.js';
import { parcelsRouter } from './modules/parcels/parcels.routes.js';
import { autopoolRouter } from './modules/autopool/autopool.routes.js';
import { walletRouter } from './modules/wallet/wallet.routes.js';
import { notificationsRouter } from './modules/notifications/notifications.routes.js';
import { supportRouter } from './modules/support/support.routes.js';
import { riderRouter } from './modules/rider/rider.routes.js';
import { adminRouter } from './modules/admin/admin.routes.js';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);
  app.use(helmet());
  app.use(
    cors({
      origin: env.corsOrigins,
      credentials: true,
    })
  );
  app.use(compression());
  app.use(express.json({ limit: '2mb' }));
  app.use(morgan(env.NODE_ENV === 'production' ? 'combined' : 'dev'));

  app.use(
    '/api',
    rateLimit({
      windowMs: 60 * 1000,
      max: 120,
      standardHeaders: true,
      legacyHeaders: false,
    })
  );

  app.get('/health', async (_req, res) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      const redisPong = await redis.ping();
      res.json({
        success: true,
        service: 'bacride-backend',
        postgres: 'connected',
        redis: redisPong === 'PONG' ? 'connected' : redisPong,
        timestamp: new Date().toISOString(),
      });
    } catch (err) {
      res.status(503).json({
        success: false,
        error: (err as Error).message,
      });
    }
  });

  app.use('/api/v1/auth', authRouter);
  app.use('/api/v1/places', placesRouter);
  app.use('/api/v1/rides', ridesRouter);
  app.use('/api/v1/parcels', parcelsRouter);
  app.use('/api/v1/autopool', autopoolRouter);
  app.use('/api/v1/wallet', walletRouter);
  app.use('/api/v1/notifications', notificationsRouter);
  app.use('/api/v1/support', supportRouter);
  app.use('/api/v1/rider', riderRouter);
  app.use('/api/v1/admin', adminRouter);

  app.use((_req, res) => {
    res.status(404).json({
      success: false,
      error: { code: 'ROUTE_NOT_FOUND', message: 'Endpoint not found' },
    });
  });

  app.use(errorHandler);
  return app;
}
