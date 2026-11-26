export type UserRole = 'student' | 'recruiter' | 'officer';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  university?: string;
  degree?: string;
  graduationYear?: string;
  skills?: string[];
  resumeText?: string;
  company?: string;
  department?: string;
}

export type JobStatus = 'open' | 'closed';
export type JobType = 'Full-Time' | 'Internship' | 'Co-op';

export interface Job {
  id: string;
  recruiterId: string;
  recruiterName: string;
  company: string;
  title: string;
  location: string;
  type: JobType;
  salaryRange?: string;
  description: string;
  skills: string[];
  status: JobStatus;
  createdAt: string;
  updatedAt: string;
  applicantCount?: number;
}

export type ApplicationStatus =
  | 'submitted'
  | 'under_review'
  | 'shortlisted'
  | 'interview'
  | 'declined';

export interface SemanticAnalysis {
  semanticScore: number;
  summary: string;
  strengths: string[];
  gaps: string[];
  model: string;
}

export interface MatchResult {
  score: number;
  matchedTerms: string[];
  missingTerms: string[];
  explanation: string;
  modelVersion: string;
  advisoryNotice: string;
  semanticAnalysis?: SemanticAnalysis;
}

export interface Application {
  id: string;
  studentId: string;
  studentName: string;
  studentDegree?: string;
  studentGraduationYear?: string;
  jobId: string;
  jobTitle: string;
  company: string;
  resumeText: string;
  coverNote: string;
  submittedAt: string;
  status: ApplicationStatus;
  decisionNote?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  matchResult: MatchResult;
}

export interface BiasCheckResult {
  id: string;
  pairName: string;
  attributeTested: string;
  variantA: { label: string; score: number };
  variantB: { label: string; score: number };
  scoreGap: number;
  passed: boolean;
  notes: string;
}

export interface ServiceMetrics {
  uptimeSeconds: number;
  totalRequests: number;
  errorCount: number;
  matchRequests: number;
  semanticMatchRequests: number;
  avgResponseTimeMs: number;
  matcherVersion: string;
}
