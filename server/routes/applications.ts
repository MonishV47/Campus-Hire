import express from 'express';
import {
  type AuthenticatedRequest,
  requireAuth,
  requireRole,
} from '../middleware/auth.ts';
import {
  applicationCreateSchema,
  decisionSchema,
} from '../middleware/validation.ts';
import { analyzeSemanticMatch } from '../services/matcher.ts';
import type { CampusHireStore } from '../services/store.ts';

export function createApplicationsRouter(store: CampusHireStore) {
  const router = express.Router();

  // FR-05, FR-08: Students see own applications; recruiters & officers inspect job applicants
  router.get('/', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    const { jobId, status, minScore, sort } = req.query;

    let apps = store.listApplications({
      studentId: user.role === 'student' ? user.id : undefined,
      jobId: typeof jobId === 'string' ? jobId : undefined,
      status: typeof status === 'string' ? status : undefined,
    });

    if (typeof minScore === 'string' && !Number.isNaN(Number(minScore))) {
      const threshold = Number(minScore);
      apps = apps.filter((a) => a.matchResult.score >= threshold);
    }

    if (sort === 'recent') {
      apps.sort(
        (a, b) =>
          new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
      );
    } else if (sort === 'score_asc') {
      apps.sort((a, b) => a.matchResult.score - b.matchResult.score);
    } else {
      apps.sort((a, b) => b.matchResult.score - a.matchResult.score);
    }

    return res.json({ applications: apps });
  });

  // FR-03: Students submit applications
  router.post(
    '/',
    requireRole('student'),
    (req: AuthenticatedRequest, res) => {
      const parsed = applicationCreateSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({
          error:
            parsed.error.issues[0]?.message || 'Invalid application payload',
          issues: parsed.error.issues,
        });
      }

      const job = store.getJobById(parsed.data.jobId);
      if (!job) {
        return res.status(404).json({ error: 'Job opening not found' });
      }
      if (job.status !== 'open') {
        return res
          .status(400)
          .json({ error: 'This job opening is closed for new applications' });
      }

      const application = store.createApplication(
        req.user!,
        job,
        parsed.data.resumeText,
        parsed.data.coverNote
      );

      return res.status(201).json({ application });
    }
  );

  // Human-in-the-loop shortlist / interview / decline decision (Recruiter or Officer only)
  router.patch(
    '/:id/decision',
    requireRole('recruiter', 'officer'),
    (req: AuthenticatedRequest, res) => {
      const parsed = decisionSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({
          error: parsed.error.issues[0]?.message || 'Invalid decision payload',
        });
      }

      const updated = store.updateApplicationDecision(
        req.params.id,
        req.user!,
        parsed.data.status,
        parsed.data.decisionNote
      );

      if (!updated) {
        return res.status(404).json({ error: 'Application not found' });
      }

      return res.json({ application: updated });
    }
  );

  // Optional Gemini semantic evaluation attached to an existing application
  router.post(
    '/:id/semantic-match',
    requireAuth,
    async (req: AuthenticatedRequest, res) => {
      const app = store.getApplicationById(req.params.id);
      if (!app) {
        return res.status(404).json({ error: 'Application not found' });
      }
      if (req.user!.role === 'student' && app.studentId !== req.user!.id) {
        return res.status(403).json({ error: 'Access denied' });
      }

      const job = store.getJobById(app.jobId);
      if (!job) {
        return res.status(404).json({ error: 'Associated job not found' });
      }

      try {
        store.metrics.semanticMatchRequests += 1;
        const semantic = await analyzeSemanticMatch(
          app.resumeText,
          `${job.title}\n${job.description}\nRequired Skills: ${job.skills.join(', ')}`
        );
        const updated = store.attachSemanticAnalysis(app.id, semantic);
        return res.json({ application: updated });
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : 'Semantic analysis service failed';
        return res.status(503).json({ error: message });
      }
    }
  );

  return router;
}
