import express from 'express';
import { BASELINE_MODEL_VERSION } from '../services/matcher.ts';
import type { CampusHireStore } from '../services/store.ts';

export function createHealthRouter(store: CampusHireStore) {
  const router = express.Router();

  router.get('/health', (_req, res) => {
    const uptimeSeconds = Math.floor(
      (Date.now() - store.metrics.startedAt) / 1000
    );
    res.json({
      status: 'ok',
      service: 'CampusHire',
      timestamp: new Date().toISOString(),
      uptimeSeconds,
      matcherVersion: BASELINE_MODEL_VERSION,
    });
  });

  router.get('/metrics', (_req, res) => {
    const {
      startedAt,
      totalRequests,
      errorCount,
      matchRequests,
      semanticMatchRequests,
      totalResponseTimeMs,
    } = store.metrics;
    const avgResponseTimeMs =
      totalRequests > 0
        ? Math.round((totalResponseTimeMs / totalRequests) * 10) / 10
        : 0;

    res.json({
      uptimeSeconds: Math.floor((Date.now() - startedAt) / 1000),
      totalRequests,
      errorCount,
      matchRequests,
      semanticMatchRequests,
      avgResponseTimeMs,
      matcherVersion: BASELINE_MODEL_VERSION,
    });
  });

  return router;
}
