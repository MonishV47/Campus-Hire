import express from 'express';
import { createAuthMiddleware } from './middleware/auth.ts';
import { createApplicationsRouter } from './routes/applications.ts';
import { createAuthRouter } from './routes/auth.ts';
import { createHealthRouter } from './routes/health.ts';
import { createJobsRouter } from './routes/jobs.ts';
import { createMatchRouter } from './routes/match.ts';
import { createOfficerRouter } from './routes/officer.ts';
import { CampusHireStore, sanitizeUser } from './services/store.ts';

export function createApp(options?: { dbFilePath?: string | null }) {
  const store = new CampusHireStore({
    dbFilePath: options?.dbFilePath,
  });

  const app = express();

  // Body size cap prevents oversized payload abuse (TC-06)
  app.use(express.json({ limit: '1mb' }));

  // Basic request timing & error metrics middleware (FR-10)
  app.use((req, res, next) => {
    const start = performance.now();
    res.on('finish', () => {
      if (req.path.startsWith('/api')) {
        const duration = performance.now() - start;
        store.metrics.totalRequests += 1;
        store.metrics.totalResponseTimeMs += duration;
        if (res.statusCode >= 500) {
          store.metrics.errorCount += 1;
        }
      }
    });
    next();
  });

  // Attach authenticated user if valid Bearer token is present
  app.use(
    createAuthMiddleware((id) => {
      const u = store.getUserById(id);
      return u ? sanitizeUser(u) : undefined;
    })
  );

  app.use('/api', createHealthRouter(store));
  app.use('/api/auth', createAuthRouter(store));
  app.use('/api/jobs', createJobsRouter(store));
  app.use('/api/applications', createApplicationsRouter(store));
  app.use('/api/match', createMatchRouter(store));
  app.use('/api/officer', createOfficerRouter(store));

  // API 404 fallback
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found' });
  });

  // Structured error handler (handles oversized payloads, malformed JSON, unexpected errors)
  app.use(
    (
      err: Error & { status?: number; type?: string },
      _req: express.Request,
      res: express.Response,
      _next: express.NextFunction
    ) => {
      if (err.type === 'entity.too.large' || err.status === 413) {
        return res.status(413).json({
          error: 'Request payload exceeds the 1MB limit.',
        });
      }
      if (err instanceof SyntaxError && err.status === 400) {
        return res.status(400).json({
          error: 'Malformed JSON request body.',
        });
      }
      store.metrics.errorCount += 1;
      console.error('[CampusHire API Error]', err.message);
      return res.status(err.status || 500).json({
        error: 'Internal server error.',
      });
    }
  );

  return { app, store };
}
