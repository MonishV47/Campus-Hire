import express from 'express';
import {
  type AuthenticatedRequest,
  requireRole,
} from '../middleware/auth.ts';
import { jobCreateSchema, jobUpdateSchema } from '../middleware/validation.ts';
import type { CampusHireStore } from '../services/store.ts';

export function createJobsRouter(store: CampusHireStore) {
  const router = express.Router();

  // FR-02: Browse job openings
  router.get('/', (req, res) => {
    const { status, type, q } = req.query;
    const jobs = store.listJobs({
      status: typeof status === 'string' ? status : undefined,
      type: typeof type === 'string' ? type : undefined,
      q: typeof q === 'string' ? q : undefined,
    });
    res.json({ jobs });
  });

  // FR-02: View job details
  router.get('/:id', (req, res) => {
    const job = store.getJobById(req.params.id);
    if (!job) {
      return res.status(404).json({ error: 'Job opening not found' });
    }
    return res.json({ job });
  });

  // FR-04: Recruiters create job postings
  router.post(
    '/',
    requireRole('recruiter', 'officer'),
    (req: AuthenticatedRequest, res) => {
      const parsed = jobCreateSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({
          error: parsed.error.issues[0]?.message || 'Invalid job posting data',
          issues: parsed.error.issues,
        });
      }
      const created = store.createJob(req.user!, parsed.data);
      return res.status(201).json({ job: created });
    }
  );

  // FR-04: Recruiters edit or close job postings
  router.patch(
    '/:id',
    requireRole('recruiter', 'officer'),
    (req: AuthenticatedRequest, res) => {
      const parsed = jobUpdateSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({
          error: parsed.error.issues[0]?.message || 'Invalid job update data',
          issues: parsed.error.issues,
        });
      }
      const updated = store.updateJob(req.params.id, parsed.data);
      if (!updated) {
        return res.status(404).json({ error: 'Job opening not found' });
      }
      return res.json({ job: updated });
    }
  );

  return router;
}
