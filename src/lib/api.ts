import type {
  Application,
  ApplicationStatus,
  BiasCheckResult,
  Job,
  JobType,
  MatchResult,
  ServiceMetrics,
  User,
  UserRole,
} from '../types.ts';

const TOKEN_KEY = 'campushire_auth_token';

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const res = await fetch(path, { ...options, headers });
  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  // Auth
  demoLogin: (role: UserRole) =>
    apiFetch<{ token: string; user: User }>('/api/auth/demo-login', {
      method: 'POST',
      body: JSON.stringify({ role }),
    }),

  login: (email: string, password: string) =>
    apiFetch<{ token: string; user: User }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  register: (payload: {
    name: string;
    email: string;
    password: string;
    role: UserRole;
    company?: string;
    degree?: string;
    graduationYear?: string;
  }) =>
    apiFetch<{ token: string; user: User }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getMe: () => apiFetch<{ user: User }>('/api/auth/me'),

  updateProfile: (payload: {
    name?: string;
    university?: string;
    degree?: string;
    graduationYear?: string;
    skills?: string[];
    resumeText?: string;
  }) =>
    apiFetch<{ user: User }>('/api/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  // Jobs
  listJobs: (params?: { status?: string; type?: string; q?: string }) => {
    const sp = new URLSearchParams();
    if (params?.status) sp.set('status', params.status);
    if (params?.type) sp.set('type', params.type);
    if (params?.q) sp.set('q', params.q);
    const qs = sp.toString();
    return apiFetch<{ jobs: Job[] }>(`/api/jobs${qs ? `?${qs}` : ''}`);
  },

  createJob: (payload: {
    title: string;
    company: string;
    location: string;
    type: JobType;
    salaryRange?: string;
    description: string;
    skills: string[];
  }) =>
    apiFetch<{ job: Job }>('/api/jobs', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateJob: (
    id: string,
    payload: Partial<{
      title: string;
      company: string;
      location: string;
      type: JobType;
      salaryRange: string;
      description: string;
      skills: string[];
      status: 'open' | 'closed';
    }>
  ) =>
    apiFetch<{ job: Job }>(`/api/jobs/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  // Applications
  listApplications: (params?: {
    jobId?: string;
    status?: string;
    minScore?: number;
    sort?: string;
  }) => {
    const sp = new URLSearchParams();
    if (params?.jobId) sp.set('jobId', params.jobId);
    if (params?.status) sp.set('status', params.status);
    if (params?.minScore !== undefined)
      sp.set('minScore', String(params.minScore));
    if (params?.sort) sp.set('sort', params.sort);
    const qs = sp.toString();
    return apiFetch<{ applications: Application[] }>(
      `/api/applications${qs ? `?${qs}` : ''}`
    );
  },

  submitApplication: (payload: {
    jobId: string;
    resumeText: string;
    coverNote?: string;
  }) =>
    apiFetch<{ application: Application }>('/api/applications', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  decideApplication: (
    id: string,
    payload: { status: ApplicationStatus; decisionNote?: string }
  ) =>
    apiFetch<{ application: Application }>(
      `/api/applications/${id}/decision`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }
    ),

  runApplicationSemanticMatch: (id: string) =>
    apiFetch<{ application: Application }>(
      `/api/applications/${id}/semantic-match`,
      { method: 'POST' }
    ),

  // Matching
  runMatch: (payload: {
    resumeText: string;
    jobDescription: string;
    skills?: string[];
  }) =>
    apiFetch<MatchResult>('/api/match', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  runSemanticMatch: (payload: {
    resumeText: string;
    jobDescription: string;
    skills?: string[];
  }) =>
    apiFetch<MatchResult>('/api/match/semantic', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Officer & Health
  getOfficerOverview: () =>
    apiFetch<{
      summary: {
        totalJobs: number;
        openJobs: number;
        closedJobs: number;
        totalApplications: number;
        studentsCount: number;
        avgMatchScore: number;
        statusCounts: Record<ApplicationStatus, number>;
      };
      jobBreakdown: Array<{
        id: string;
        title: string;
        company: string;
        status: string;
        applicantCount: number;
        shortlistedCount: number;
        avgScore: number;
      }>;
      recentReviews: Array<{
        id: string;
        candidateCode: string;
        jobTitle: string;
        company: string;
        matchScore: number;
        status: ApplicationStatus;
        reviewedBy?: string;
        reviewedAt?: string;
        decisionNote?: string;
      }>;
    }>('/api/officer/overview'),

  runBiasCheck: () =>
    apiFetch<{
      testedAt: string;
      modelVersion: string;
      results: BiasCheckResult[];
      caveat: string;
    }>('/api/officer/bias-check', { method: 'POST' }),

  getHealth: () =>
    apiFetch<{
      status: string;
      service: string;
      timestamp: string;
      uptimeSeconds: number;
      matcherVersion: string;
    }>('/api/health'),

  getMetrics: () => apiFetch<ServiceMetrics>('/api/metrics'),
};
