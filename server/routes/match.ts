import express from 'express';
import { createRateLimiter } from '../middleware/auth.ts';
import { validateMatchInput } from '../middleware/validation.ts';
import { analyzeSemanticMatch, scoreResume } from '../services/matcher.ts';
import type { CampusHireStore } from '../services/store.ts';

export function createMatchRouter(store: CampusHireStore) {
  const router = express.Router();
  const matchLimiter = createRateLimiter(60, 60_000);

  // FR-06, FR-07: Transparent baseline resume-to-job match endpoint
  router.post('/', matchLimiter, (req, res) => {
    const parsed = validateMatchInput(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid match input',
        issues: parsed.error.issues,
      });
    }

    store.metrics.matchRequests += 1;
    const result = scoreResume(
      parsed.data.resumeText,
      parsed.data.jobDescription,
      parsed.data.skills
    );
    return res.json(result);
  });

  // Optional Gemini semantic matching endpoint (advisory only)
  router.post('/semantic', matchLimiter, async (req, res) => {
    const parsed = validateMatchInput(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid match input',
        issues: parsed.error.issues,
      });
    }

    store.metrics.matchRequests += 1;
    store.metrics.semanticMatchRequests += 1;

    const baseline = scoreResume(
      parsed.data.resumeText,
      parsed.data.jobDescription,
      parsed.data.skills
    );

    try {
      const semanticAnalysis = await analyzeSemanticMatch(
        parsed.data.resumeText,
        parsed.data.jobDescription
      );
      return res.json({
        ...baseline,
        semanticAnalysis,
      });
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Semantic analysis service unavailable';
      return res.status(503).json({
        error: message,
        baseline,
      });
    }
  });

  return router;
}
