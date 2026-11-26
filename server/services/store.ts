import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import type {
  Application,
  Job,
  User,
  UserRole,
} from '../../src/types.ts';
import { hashPassword } from '../middleware/auth.ts';
import { scoreResume } from './matcher.ts';

export interface StoredUser extends User {
  passwordHash: string;
}

export interface DatabaseState {
  users: StoredUser[];
  jobs: Job[];
  applications: Application[];
}

export interface MetricsState {
  startedAt: number;
  totalRequests: number;
  errorCount: number;
  matchRequests: number;
  semanticMatchRequests: number;
  totalResponseTimeMs: number;
}

export function sanitizeUser(user: StoredUser): User {
  const { passwordHash: _removed, ...safe } = user;
  return safe;
}

function buildSeedState(): DatabaseState {
  const now = new Date().toISOString();
  const demoPassHash = hashPassword('CampusHire2026!');

  const users: StoredUser[] = [
    {
      id: 'stu-1',
      name: 'Aarav Nair',
      email: 'aarav.nair@campus.edu',
      role: 'student',
      passwordHash: demoPassHash,
      university: 'National Institute of Engineering',
      degree: 'B.Tech Computer Science & Engineering',
      graduationYear: '2026',
      skills: ['TypeScript', 'React', 'Node.js', 'Express', 'SQL', 'Docker', 'Git'],
      resumeText: [
        'Aarav Nair — Final Year B.Tech Computer Science Student',
        'Technical Skills: TypeScript, JavaScript, React, Node.js, Express, PostgreSQL, SQL, REST APIs, Docker, Git, Jest, HTML, CSS, Tailwind.',
        'Projects:',
        '1. Campus Events Portal: Built a React and Express web application with REST API endpoints, role-based authentication, Zod input validation, and PostgreSQL persistence.',
        '2. Distributed Log Viewer: Implemented Node.js worker services, Docker containerization, and automated unit tests achieving 82% coverage.',
        'Internship: Software Engineering Intern (Summer 2025) — Contributed to frontend dashboard components, API error handling, and CI pipelines using GitHub Actions.',
      ].join('\n'),
    },
    {
      id: 'stu-2',
      name: 'Meera Kulkarni',
      email: 'meera.k@campus.edu',
      role: 'student',
      passwordHash: demoPassHash,
      university: 'National Institute of Engineering',
      degree: 'B.Tech Information Technology',
      graduationYear: '2026',
      skills: ['Python', 'SQL', 'Pandas', 'scikit-learn', 'Tableau', 'Statistics'],
      resumeText: [
        'Meera Kulkarni — B.Tech Information Technology (Class of 2026)',
        'Technical Skills: Python, SQL, Pandas, NumPy, scikit-learn, Data Visualization, ETL Pipelines, Statistics, Jupyter, Git.',
        'Projects:',
        '1. Placement Trend Analyzer: Processed anonymized placement datasets using Python and SQL, built interactive cohort dashboards, and documented fairness metrics.',
        '2. Customer Churn Classifier: Evaluated logistic regression and random forest models with precision-recall analysis.',
      ].join('\n'),
    },
    {
      id: 'stu-3',
      name: 'Rohan Deshmukh',
      email: 'rohan.d@campus.edu',
      role: 'student',
      passwordHash: demoPassHash,
      university: 'National Institute of Engineering',
      degree: 'B.E. Electronics & Computing',
      graduationYear: '2026',
      skills: ['Java', 'Spring Boot', 'SQL', 'Kubernetes', 'Linux', 'CI/CD'],
      resumeText: [
        'Rohan Deshmukh — B.E. Electronics & Computing',
        'Technical Skills: Java, Python, SQL, Spring Boot, REST APIs, Linux, Docker, GitHub Actions, Automated Testing, Selenium.',
        'Projects:',
        '1. Inventory Microservice: Designed Java and SQL backend service with containerized deployment and health monitoring endpoints.',
      ].join('\n'),
    },
    {
      id: 'rec-1',
      name: 'Priya Menon',
      email: 'priya.menon@veridiansys.com',
      role: 'recruiter',
      passwordHash: demoPassHash,
      company: 'Veridian Systems',
      department: 'University Talent Acquisition',
    },
    {
      id: 'off-1',
      name: 'Dr. Kavita Rao',
      email: 'placement.officer@campus.edu',
      role: 'officer',
      passwordHash: demoPassHash,
      university: 'National Institute of Engineering',
      department: 'Career & Placement Cell',
    },
  ];

  const jobs: Job[] = [
    {
      id: 'job-1',
      recruiterId: 'rec-1',
      recruiterName: 'Priya Menon',
      company: 'Veridian Systems',
      title: 'Associate Full-Stack Software Engineer',
      location: 'Bengaluru (Hybrid)',
      type: 'Full-Time',
      salaryRange: '$75,000 - $90,000',
      description:
        'Join our core product platform team to build responsive React interfaces, modular Node.js and Express REST APIs, and automated test suites. Candidates should understand TypeScript, SQL data modeling, Docker containers, and CI workflows.',
      skills: ['TypeScript', 'React', 'Node.js', 'Express', 'SQL', 'Docker', 'REST'],
      status: 'open',
      createdAt: '2026-11-18T09:00:00.000Z',
      updatedAt: now,
    },
    {
      id: 'job-2',
      recruiterId: 'rec-1',
      recruiterName: 'Priya Menon',
      company: 'Northstar Analytics',
      title: 'Junior Data & ML Analyst',
      location: 'Hyderabad (On-site)',
      type: 'Full-Time',
      salaryRange: '$70,000 - $84,000',
      description:
        'Work with product and risk teams to analyze structured telemetry, write reproducible SQL queries, build Python data pipelines with Pandas, and evaluate statistical models with transparent bias and error checks.',
      skills: ['Python', 'SQL', 'Pandas', 'Statistics', 'Data Visualization', 'Git'],
      status: 'open',
      createdAt: '2026-11-19T11:30:00.000Z',
      updatedAt: now,
    },
    {
      id: 'job-3',
      recruiterId: 'rec-1',
      recruiterName: 'Priya Menon',
      company: 'Veridian Systems',
      title: 'Cloud & QA Automation Intern',
      location: 'Remote',
      type: 'Internship',
      salaryRange: '$2,400 / month',
      description:
        'Support release engineering by writing automated API and browser integration tests using Jest, Postman, and Selenium. Maintain Docker build images, Linux scripts, and GitHub Actions CI pipelines.',
      skills: ['Docker', 'Linux', 'CI/CD', 'Selenium', 'GitHub Actions', 'Testing'],
      status: 'open',
      createdAt: '2026-11-20T14:15:00.000Z',
      updatedAt: now,
    },
    {
      id: 'job-4',
      recruiterId: 'rec-1',
      recruiterName: 'Priya Menon',
      company: 'Aurelia FinTech',
      title: 'Frontend Product Engineering Co-op',
      location: 'Pune (Hybrid)',
      type: 'Co-op',
      salaryRange: '$2,800 / month',
      description:
        'Build accessible, responsive web workflows in React, TypeScript, and Tailwind CSS. Collaborate closely with designers on WCAG contrast, keyboard navigation, and client-side state management.',
      skills: ['React', 'TypeScript', 'Tailwind', 'HTML', 'CSS', 'Accessibility'],
      status: 'open',
      createdAt: '2026-11-21T10:00:00.000Z',
      updatedAt: now,
    },
    {
      id: 'job-5',
      recruiterId: 'rec-1',
      recruiterName: 'Priya Menon',
      company: 'Kestrel Cloud',
      title: 'Backend Platform Graduate Trainee',
      location: 'Chennai (On-site)',
      type: 'Full-Time',
      salaryRange: '$68,000 - $78,000',
      description:
        'Develop reliable Java and SQL backend services, implement structured error logging, health endpoints, and container orchestration with Docker and Kubernetes.',
      skills: ['Java', 'SQL', 'Docker', 'Kubernetes', 'REST', 'Linux'],
      status: 'closed',
      createdAt: '2026-11-10T08:00:00.000Z',
      updatedAt: now,
    },
  ];

  const createSeedApp = (
    id: string,
    student: StoredUser,
    job: Job,
    status: Application['status'],
    submittedAt: string,
    coverNote: string,
    decisionNote?: string
  ): Application => {
    const matchResult = scoreResume(
      student.resumeText || '',
      job.description,
      job.skills
    );
    return {
      id,
      studentId: student.id,
      studentName: student.name,
      studentDegree: student.degree,
      studentGraduationYear: student.graduationYear,
      jobId: job.id,
      jobTitle: job.title,
      company: job.company,
      resumeText: student.resumeText || '',
      coverNote,
      submittedAt,
      status,
      decisionNote,
      reviewedBy: decisionNote ? 'Priya Menon' : undefined,
      reviewedAt: decisionNote ? now : undefined,
      matchResult,
    };
  };

  const applications: Application[] = [
    createSeedApp(
      'app-1',
      users[0],
      jobs[0],
      'shortlisted',
      '2026-11-22T10:15:00.000Z',
      'Built full-stack React + Express apps with Zod validation and Docker.',
      'Strong alignment with React, Express, TypeScript, and Docker stack. Invited to technical round.'
    ),
    createSeedApp(
      'app-2',
      users[1],
      jobs[1],
      'interview',
      '2026-11-22T14:20:00.000Z',
      'Experienced in Python data pipelines, SQL cohort analysis, and fairness auditing.',
      'Relevant Python and SQL analytical projects verified by recruiter.'
    ),
    createSeedApp(
      'app-3',
      users[2],
      jobs[0],
      'under_review',
      '2026-11-23T09:40:00.000Z',
      'Strong backend engineering foundation in Java, SQL, Docker, and automated testing.'
    ),
    createSeedApp(
      'app-4',
      users[2],
      jobs[2],
      'shortlisted',
      '2026-11-23T16:05:00.000Z',
      'Hands-on Selenium, Docker, and GitHub Actions experience from university lab projects.',
      'Good match for CI/CD and Selenium automation internship.'
    ),
    createSeedApp(
      'app-5',
      users[0],
      jobs[3],
      'submitted',
      '2026-11-24T11:00:00.000Z',
      'Interested in accessible React and Tailwind frontend engineering.'
    ),
  ];

  return { users, jobs, applications };
}

export class CampusHireStore {
  private state: DatabaseState;
  private dbFilePath: string | null;
  public metrics: MetricsState;

  constructor(options?: { dbFilePath?: string | null }) {
    this.dbFilePath =
      options?.dbFilePath === undefined
        ? path.resolve(process.cwd(), 'data', 'campushire.json')
        : options.dbFilePath;

    this.metrics = {
      startedAt: Date.now(),
      totalRequests: 0,
      errorCount: 0,
      matchRequests: 0,
      semanticMatchRequests: 0,
      totalResponseTimeMs: 0,
    };

    if (this.dbFilePath && fs.existsSync(this.dbFilePath)) {
      try {
        const raw = fs.readFileSync(this.dbFilePath, 'utf8');
        this.state = JSON.parse(raw) as DatabaseState;
      } catch {
        this.state = buildSeedState();
        this.persist();
      }
    } else {
      this.state = buildSeedState();
      this.persist();
    }
  }

  private persist() {
    if (!this.dbFilePath) return;
    const dir = path.dirname(this.dbFilePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(this.dbFilePath, JSON.stringify(this.state, null, 2), 'utf8');
  }

  // Users
  getUserById(id: string): StoredUser | undefined {
    return this.state.users.find((u) => u.id === id);
  }

  getUserByEmail(email: string): StoredUser | undefined {
    const normalized = email.trim().toLowerCase();
    return this.state.users.find((u) => u.email.toLowerCase() === normalized);
  }

  getDemoUserByRole(role: UserRole): StoredUser | undefined {
    return this.state.users.find((u) => u.role === role);
  }

  createUser(input: {
    name: string;
    email: string;
    password: string;
    role: UserRole;
    company?: string;
    degree?: string;
    graduationYear?: string;
  }): StoredUser {
    const user: StoredUser = {
      id: `usr-${crypto.randomUUID().slice(0, 8)}`,
      name: input.name,
      email: input.email.toLowerCase(),
      role: input.role,
      passwordHash: hashPassword(input.password),
      company: input.company,
      degree: input.degree,
      graduationYear: input.graduationYear,
      skills: [],
      resumeText: '',
    };
    this.state.users.push(user);
    this.persist();
    return user;
  }

  updateUserProfile(
    userId: string,
    updates: Partial<
      Pick<
        StoredUser,
        'name' | 'university' | 'degree' | 'graduationYear' | 'skills' | 'resumeText'
      >
    >
  ): StoredUser | undefined {
    const user = this.getUserById(userId);
    if (!user) return undefined;
    Object.assign(user, updates);
    this.persist();
    return user;
  }

  // Jobs
  listJobs(filters?: { status?: string; type?: string; q?: string }): Job[] {
    let list = this.state.jobs.map((job) => ({
      ...job,
      applicantCount: this.state.applications.filter((a) => a.jobId === job.id)
        .length,
    }));

    if (filters?.status && filters.status !== 'all') {
      list = list.filter((j) => j.status === filters.status);
    }
    if (filters?.type && filters.type !== 'all') {
      list = list.filter((j) => j.type === filters.type);
    }
    if (filters?.q) {
      const q = filters.q.trim().toLowerCase();
      list = list.filter(
        (j) =>
          j.title.toLowerCase().includes(q) ||
          j.company.toLowerCase().includes(q) ||
          j.location.toLowerCase().includes(q) ||
          j.skills.some((s) => s.toLowerCase().includes(q))
      );
    }

    return list.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  getJobById(id: string): Job | undefined {
    const job = this.state.jobs.find((j) => j.id === id);
    if (!job) return undefined;
    return {
      ...job,
      applicantCount: this.state.applications.filter((a) => a.jobId === job.id)
        .length,
    };
  }

  createJob(
    recruiter: User,
    input: Omit<
      Job,
      'id' | 'recruiterId' | 'recruiterName' | 'status' | 'createdAt' | 'updatedAt'
    >
  ): Job {
    const now = new Date().toISOString();
    const job: Job = {
      id: `job-${crypto.randomUUID().slice(0, 8)}`,
      recruiterId: recruiter.id,
      recruiterName: recruiter.name,
      company: input.company,
      title: input.title,
      location: input.location,
      type: input.type,
      salaryRange: input.salaryRange,
      description: input.description,
      skills: input.skills,
      status: 'open',
      createdAt: now,
      updatedAt: now,
    };
    this.state.jobs.unshift(job);
    this.persist();
    return { ...job, applicantCount: 0 };
  }

  updateJob(id: string, updates: Partial<Job>): Job | undefined {
    const job = this.state.jobs.find((j) => j.id === id);
    if (!job) return undefined;
    Object.assign(job, updates, { updatedAt: new Date().toISOString() });
    this.persist();
    return this.getJobById(id);
  }

  // Applications
  listApplications(filters?: {
    studentId?: string;
    jobId?: string;
    status?: string;
  }): Application[] {
    let list = [...this.state.applications];
    if (filters?.studentId) {
      list = list.filter((a) => a.studentId === filters.studentId);
    }
    if (filters?.jobId && filters.jobId !== 'all') {
      list = list.filter((a) => a.jobId === filters.jobId);
    }
    if (filters?.status && filters.status !== 'all') {
      list = list.filter((a) => a.status === filters.status);
    }
    return list.sort((a, b) => b.matchResult.score - a.matchResult.score);
  }

  getApplicationById(id: string): Application | undefined {
    return this.state.applications.find((a) => a.id === id);
  }

  createApplication(
    student: User,
    job: Job,
    resumeText: string,
    coverNote: string
  ): Application {
    const existing = this.state.applications.find(
      (a) => a.studentId === student.id && a.jobId === job.id
    );
    const matchResult = scoreResume(resumeText, job.description, job.skills);
    const now = new Date().toISOString();

    if (existing) {
      existing.resumeText = resumeText;
      existing.coverNote = coverNote;
      existing.submittedAt = now;
      existing.matchResult = matchResult;
      this.persist();
      return existing;
    }

    const app: Application = {
      id: `app-${crypto.randomUUID().slice(0, 8)}`,
      studentId: student.id,
      studentName: student.name,
      studentDegree: student.degree,
      studentGraduationYear: student.graduationYear,
      jobId: job.id,
      jobTitle: job.title,
      company: job.company,
      resumeText,
      coverNote,
      submittedAt: now,
      status: 'submitted',
      matchResult,
    };
    this.state.applications.unshift(app);
    this.persist();
    return app;
  }

  updateApplicationDecision(
    id: string,
    reviewer: User,
    status: Application['status'],
    decisionNote: string
  ): Application | undefined {
    const app = this.state.applications.find((a) => a.id === id);
    if (!app) return undefined;
    app.status = status;
    app.decisionNote = decisionNote;
    app.reviewedBy = reviewer.name;
    app.reviewedAt = new Date().toISOString();
    this.persist();
    return app;
  }

  attachSemanticAnalysis(
    applicationId: string,
    semantic: NonNullable<Application['matchResult']['semanticAnalysis']>
  ): Application | undefined {
    const app = this.state.applications.find((a) => a.id === applicationId);
    if (!app) return undefined;
    app.matchResult = {
      ...app.matchResult,
      semanticAnalysis: semantic,
    };
    this.persist();
    return app;
  }

  getSummaryStats() {
    const totalJobs = this.state.jobs.length;
    const openJobs = this.state.jobs.filter((j) => j.status === 'open').length;
    const totalApplications = this.state.applications.length;
    const studentsCount = this.state.users.filter(
      (u) => u.role === 'student'
    ).length;

    const statusCounts: Record<Application['status'], number> = {
      submitted: 0,
      under_review: 0,
      shortlisted: 0,
      interview: 0,
      declined: 0,
    };

    let scoreSum = 0;
    for (const app of this.state.applications) {
      statusCounts[app.status] += 1;
      scoreSum += app.matchResult.score;
    }

    const avgMatchScore =
      totalApplications > 0 ? Math.round(scoreSum / totalApplications) : 0;

    return {
      totalJobs,
      openJobs,
      closedJobs: totalJobs - openJobs,
      totalApplications,
      studentsCount,
      avgMatchScore,
      statusCounts,
    };
  }
}
