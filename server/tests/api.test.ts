import request from 'supertest';
import { beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../app.ts';

describe('CampusHire Express API Integration Tests (TC-01 to TC-08, FR-10)', () => {
  const { app } = createApp({ dbFilePath: null });
  let studentToken = '';
  let recruiterToken = '';
  let officerToken = '';
  let createdJobId = '';

  beforeAll(async () => {
    const [stuRes, recRes, offRes] = await Promise.all([
      request(app).post('/api/auth/demo-login').send({ role: 'student' }),
      request(app).post('/api/auth/demo-login').send({ role: 'recruiter' }),
      request(app).post('/api/auth/demo-login').send({ role: 'officer' }),
    ]);

    studentToken = stuRes.body.token;
    recruiterToken = recRes.body.token;
    officerToken = offRes.body.token;
  });

  it('FR-10 / TC-12: GET /api/health returns service health status', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.service).toBe('CampusHire');
  });

  it('TC-01: Recruiter submits valid job posting and it becomes visible', async () => {
    const createRes = await request(app)
      .post('/api/jobs')
      .set('Authorization', `Bearer ${recruiterToken}`)
      .send({
        title: 'Graduate Platform Engineer',
        company: 'Veridian Systems',
        location: 'Bengaluru',
        type: 'Full-Time',
        description:
          'Build modular Express APIs, SQL schemas, React dashboards, and Docker containers.',
        skills: ['TypeScript', 'Express', 'SQL', 'Docker'],
      });

    expect(createRes.status).toBe(201);
    expect(createRes.body.job.title).toBe('Graduate Platform Engineer');
    createdJobId = createRes.body.job.id;

    const listRes = await request(app).get('/api/jobs');
    expect(listRes.status).toBe(200);
    expect(listRes.body.jobs.some((j: { id: string }) => j.id === createdJobId)).toBe(true);
  });

  it('TC-02: Submitting job posting with missing title returns 400 validation error', async () => {
    const res = await request(app)
      .post('/api/jobs')
      .set('Authorization', `Bearer ${recruiterToken}`)
      .send({
        company: 'Veridian Systems',
        location: 'Bengaluru',
        type: 'Full-Time',
        description: 'Valid description over twenty characters long.',
        skills: ['React'],
      });

    expect(res.status).toBe(400);
    expect(res.body.error).toBeTruthy();
  });

  it('TC-07: Student attempting recruiter-only endpoint receives 403 Access Denied', async () => {
    const res = await request(app)
      .post('/api/jobs')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        title: 'Unauthorized Role Attempt',
        company: 'Test Corp',
        location: 'Remote',
        type: 'Internship',
        description: 'Should be blocked by role-based access control.',
        skills: ['JavaScript'],
      });

    expect(res.status).toBe(403);
    expect(res.body.error).toContain('Access denied');
  });

  it('TC-03: Student submits valid application and match score is recorded', async () => {
    const res = await request(app)
      .post('/api/applications')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        jobId: createdJobId,
        resumeText:
          'Senior student experienced in TypeScript, Express, React, SQL, and Docker containers.',
        coverNote: 'Excited to contribute to the platform engineering team.',
      });

    expect(res.status).toBe(201);
    expect(res.body.application.jobId).toBe(createdJobId);
    expect(res.body.application.matchResult.score).toBeGreaterThan(0);
    expect(res.body.application.matchResult.advisoryNotice).toContain('advisory');
  });

  it('TC-08: Recruiter views candidate list and records human decision', async () => {
    const listRes = await request(app)
      .get(`/api/applications?jobId=${createdJobId}`)
      .set('Authorization', `Bearer ${recruiterToken}`);

    expect(listRes.status).toBe(200);
    expect(listRes.body.applications.length).toBeGreaterThanOrEqual(1);

    const appId = listRes.body.applications[0].id;
    const decRes = await request(app)
      .patch(`/api/applications/${appId}/decision`)
      .set('Authorization', `Bearer ${recruiterToken}`)
      .send({
        status: 'shortlisted',
        decisionNote: 'Verified SQL and Express project experience.',
      });

    expect(decRes.status).toBe(200);
    expect(decRes.body.application.status).toBe('shortlisted');
  });

  it('TC-04 & TC-05: POST /api/match scores valid input and rejects empty input with 400', async () => {
    const validRes = await request(app).post('/api/match').send({
      resumeText: 'Built React, TypeScript, Node.js, and SQL applications in Docker.',
      jobDescription: 'Seeking engineer with React, TypeScript, Node.js, and SQL skills.',
    });
    expect(validRes.status).toBe(200);
    expect(validRes.body.score).toBeGreaterThan(50);
    expect(Array.isArray(validRes.body.matchedTerms)).toBe(true);

    const emptyRes = await request(app).post('/api/match').send({
      resumeText: '',
      jobDescription: 'Valid job description with more than twenty characters.',
    });
    expect(emptyRes.status).toBe(400);
  });

  it('TC-06: Oversized input (>50,000 chars) is rejected with 400 validation error', async () => {
    const oversizedResume = 'a'.repeat(55000);
    const res = await request(app).post('/api/match').send({
      resumeText: oversizedResume,
      jobDescription: 'Valid job description with more than twenty characters.',
    });
    expect(res.status).toBe(400);
  });

  it('FR-09: Placement officer retrieves overview and runs counterfactual bias audit', async () => {
    const overviewRes = await request(app)
      .get('/api/officer/overview')
      .set('Authorization', `Bearer ${officerToken}`);
    expect(overviewRes.status).toBe(200);
    expect(overviewRes.body.summary.totalJobs).toBeGreaterThan(0);

    const biasRes = await request(app)
      .post('/api/officer/bias-check')
      .set('Authorization', `Bearer ${officerToken}`);
    expect(biasRes.status).toBe(200);
    expect(biasRes.body.results.length).toBe(3);
    expect(biasRes.body.results.every((r: { passed: boolean }) => r.passed)).toBe(true);
  });
});
