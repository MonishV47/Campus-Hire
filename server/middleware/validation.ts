import { z } from 'zod';

export const matchInputSchema = z.object({
  resumeText: z
    .string({ error: 'Resume text is required' })
    .trim()
    .min(20, 'Resume text must be at least 20 characters')
    .max(50000, 'Resume text must not exceed 50,000 characters'),
  jobDescription: z
    .string({ error: 'Job description is required' })
    .trim()
    .min(20, 'Job description must be at least 20 characters')
    .max(20000, 'Job description must not exceed 20,000 characters'),
  skills: z.array(z.string().trim().min(1).max(50)).max(30).optional(),
});

export function validateMatchInput(body: unknown) {
  return matchInputSchema.safeParse(body);
}

export const jobCreateSchema = z.object({
  title: z
    .string({ error: 'Job title is required' })
    .trim()
    .min(3, 'Job title must be at least 3 characters')
    .max(120, 'Job title must be under 120 characters'),
  company: z
    .string({ error: 'Company name is required' })
    .trim()
    .min(2, 'Company name must be at least 2 characters')
    .max(100, 'Company name must be under 100 characters'),
  location: z
    .string({ error: 'Location is required' })
    .trim()
    .min(2, 'Location must be at least 2 characters')
    .max(100, 'Location must be under 100 characters'),
  type: z.enum(['Full-Time', 'Internship', 'Co-op']),
  salaryRange: z.string().trim().max(80).optional(),
  description: z
    .string({ error: 'Job description is required' })
    .trim()
    .min(20, 'Job description must be at least 20 characters')
    .max(20000, 'Job description must not exceed 20,000 characters'),
  skills: z
    .array(z.string().trim().min(1).max(50))
    .min(1, 'At least one required skill is needed')
    .max(30, 'Maximum 30 skills allowed'),
});

export const jobUpdateSchema = jobCreateSchema.partial().extend({
  status: z.enum(['open', 'closed']).optional(),
});

export const applicationCreateSchema = z.object({
  jobId: z.string({ error: 'Job ID is required' }).trim().min(1),
  resumeText: z
    .string({ error: 'Resume text is required' })
    .trim()
    .min(20, 'Resume text must be at least 20 characters')
    .max(50000, 'Resume text must not exceed 50,000 characters'),
  coverNote: z
    .string()
    .trim()
    .max(2000, 'Cover note must not exceed 2,000 characters')
    .optional()
    .default(''),
});

export const decisionSchema = z.object({
  status: z.enum([
    'submitted',
    'under_review',
    'shortlisted',
    'interview',
    'declined',
  ]),
  decisionNote: z
    .string()
    .trim()
    .max(1000, 'Decision note must not exceed 1,000 characters')
    .optional()
    .default(''),
});

export const profileUpdateSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  university: z.string().trim().max(150).optional(),
  degree: z.string().trim().max(150).optional(),
  graduationYear: z.string().trim().max(20).optional(),
  skills: z.array(z.string().trim().min(1).max(50)).max(30).optional(),
  resumeText: z.string().trim().max(50000).optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Valid email address required'),
  password: z.string().min(4, 'Password must be at least 4 characters'),
});

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().trim().email('Valid email address required'),
  password: z.string().min(6, 'Password must be at least 6 characters').max(100),
  role: z.enum(['student', 'recruiter', 'officer']),
  company: z.string().trim().max(100).optional(),
  degree: z.string().trim().max(120).optional(),
  graduationYear: z.string().trim().max(20).optional(),
});

export const demoLoginSchema = z.object({
  role: z.enum(['student', 'recruiter', 'officer']),
});
