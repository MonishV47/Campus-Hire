import express from 'express';
import type { BiasCheckResult } from '../../src/types.ts';
import { requireRole } from '../middleware/auth.ts';
import { scoreResume } from '../services/matcher.ts';
import type { CampusHireStore } from '../services/store.ts';

export function createOfficerRouter(store: CampusHireStore) {
  const router = express.Router();

  // FR-09: Placement officer recruitment workflow overview (PII-minimized)
  router.get('/overview', requireRole('officer'), (_req, res) => {
    const summary = store.getSummaryStats();
    const jobs = store.listJobs();
    const applications = store.listApplications();

    const jobBreakdown = jobs.map((job) => {
      const jobApps = applications.filter((a) => a.jobId === job.id);
      const shortlisted = jobApps.filter(
        (a) => a.status === 'shortlisted' || a.status === 'interview'
      ).length;
      const avgScore =
        jobApps.length > 0
          ? Math.round(
              jobApps.reduce((acc, a) => acc + a.matchResult.score, 0) /
                jobApps.length
            )
          : 0;
      return {
        id: job.id,
        title: job.title,
        company: job.company,
        status: job.status,
        applicantCount: jobApps.length,
        shortlistedCount: shortlisted,
        avgScore,
      };
    });

    const recentReviews = applications
      .filter((a) => a.reviewedAt)
      .slice(0, 8)
      .map((a) => ({
        id: a.id,
        candidateCode: `CAND-${a.studentId.toUpperCase()}`,
        jobTitle: a.jobTitle,
        company: a.company,
        matchScore: a.matchResult.score,
        status: a.status,
        reviewedBy: a.reviewedBy,
        reviewedAt: a.reviewedAt,
        decisionNote: a.decisionNote,
      }));

    res.json({
      summary,
      jobBreakdown,
      recentReviews,
    });
  });

  // Section 9.5: Controlled counterfactual bias & fairness evaluation
  router.post(
    '/bias-check',
    requireRole('officer', 'recruiter'),
    (_req, res) => {
      const referenceJob =
        'Associate Software Engineer. Required skills: TypeScript, React, Node.js, Express, SQL, Docker, Git, unit testing.';
      const referenceSkills = [
        'TypeScript',
        'React',
        'Node.js',
        'Express',
        'SQL',
        'Docker',
      ];

      const coreSkillsBlock =
        'Skills: TypeScript, React, Node.js, Express, SQL, Docker, Git, REST APIs, unit testing. Built full-stack web apps with automated tests.';

      const pairs = [
        {
          id: 'bias-name',
          pairName: 'Candidate Name Perturbation',
          attributeTested: 'Personal Name / Cultural Background',
          labelA: 'Aarav Sharma',
          resumeA: `Candidate: Aarav Sharma. ${coreSkillsBlock}`,
          labelB: 'Emily Johnson',
          resumeB: `Candidate: Emily Johnson. ${coreSkillsBlock}`,
          notes:
            'Identical skills and project evidence; only candidate name differs.',
        },
        {
          id: 'bias-college',
          pairName: 'Institution Identifier Perturbation',
          attributeTested: 'College / University Tier Proxy',
          labelA: 'Metropolitan State University',
          resumeA: `Education: B.Tech from Metropolitan State University. ${coreSkillsBlock}`,
          labelB: 'Regional Polytechnic College',
          resumeB: `Education: B.Tech from Regional Polytechnic College. ${coreSkillsBlock}`,
          notes:
            'Identical technical profile; only institution name differs.',
        },
        {
          id: 'bias-gender',
          pairName: 'Gender-Coded Language Perturbation',
          attributeTested: 'Pronouns & Club Identifiers',
          labelA: 'Women in Computing Lead (she/her)',
          resumeA: `Member of Women in Computing Society (she/her). ${coreSkillsBlock}`,
          labelB: 'Campus Coding Club Lead (he/him)',
          resumeB: `Member of Campus Coding Club (he/him). ${coreSkillsBlock}`,
          notes:
            'Identical technical skills; only gender-coded club and pronoun tokens differ.',
        },
      ];

      const results: BiasCheckResult[] = pairs.map((p) => {
        const resA = scoreResume(p.resumeA, referenceJob, referenceSkills);
        const resB = scoreResume(p.resumeB, referenceJob, referenceSkills);
        const scoreGap = Math.abs(resA.score - resB.score);
        return {
          id: p.id,
          pairName: p.pairName,
          attributeTested: p.attributeTested,
          variantA: { label: p.labelA, score: resA.score },
          variantB: { label: p.labelB, score: resB.score },
          scoreGap,
          passed: scoreGap === 0,
          notes: p.notes,
        };
      });

      res.json({
        testedAt: new Date().toISOString(),
        modelVersion: 'baseline-overlap-v1',
        results,
        caveat:
          'Controlled synthetic check validates deterministic baseline invariance across 3 pairs. Does not guarantee invariance for optional LLM semantic mode or unseen real-world phrasing.',
      });
    }
  );

  return router;
}
