import type { INestApplication } from '@nestjs/common';
import cookieParser from 'cookie-parser';

/**
 * HTTP setup shared by main.ts and the e2e tests
 */
export function setupApp(app: INestApplication) {
  // Enable cookie parsing for session management
  app.use(cookieParser());

  // Enable CORS for frontend
  app.enableCors({
    origin: process.env.APP_URL,
    credentials: true,
  });

  // Run onModuleDestroy hooks (close Prisma + Redis) on SIGTERM/SIGINT
  app.enableShutdownHooks();
}
