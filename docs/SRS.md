# Software Requirements Specification (SRS) — CampusHire

## 1. Purpose & Scope
CampusHire is a full-stack campus placement portal combining job-posting management, student application submission, placement officer oversight, and an explainable AI-assisted resume-to-job matching service. All automated scores are strictly advisory; human recruiters retain final decision-making authority.

## 2. User Roles
| Role | Responsibilities |
| :--- | :--- |
| **Student** | Maintain profile and resume, browse job openings, preview advisory match scores, submit applications, and track application status. |
| **Recruiter** | Create, edit, and close job listings; review ranked applicants; inspect matched/missing terms and AI semantic explanations; record human shortlist/interview/decline decisions. |
| **Placement Officer** | Monitor overall recruitment pipeline activity, review PII-minimized audit logs, run counterfactual bias checks, and inspect API health and service metrics. |

## 3. Functional Requirements
| ID | Requirement | Implementation |
| :--- | :--- | :--- |
| **FR-01** | Students can create or manage a profile. | `PATCH /api/auth/profile` & Student Profile tab |
| **FR-02** | Students can browse job openings and view job details. | `GET /api/jobs`, `GET /api/jobs/:id` & Student Job Browser |
| **FR-03** | Students can submit applications. | `POST /api/applications` |
| **FR-04** | Recruiters can create, edit, and close job postings. | `POST /api/jobs`, `PATCH /api/jobs/:id` |
| **FR-05** | Recruiters can view applicants for each job. | `GET /api/applications` |
| **FR-06** | Matching service compares resume text and job description text. | `POST /api/match`, `POST /api/match/semantic` |
| **FR-07** | Matching output contains score, matched terms, and explanation. | `scoreResume()` & `MatchResultCard` |
| **FR-08** | Recruiters can sort or filter candidate results. | Query filters (`jobId`, `status`, `minScore`, `sort`) |
| **FR-09** | Placement officers can monitor recruitment workflow. | `GET /api/officer/overview` & Officer Workspace |
| **FR-10** | System logs errors and provides health status. | `GET /api/health`, `GET /api/metrics` |

## 4. Non-Functional Requirements
- **Security**: HMAC-SHA256 bearer authentication, scrypt password hashing, RBAC route guards (`401`/`403`), Zod input validation, 1MB payload cap, and sliding-window rate limiting.
- **Explainability**: Every match score reports matched terms, missing terms, model version, and an explicit advisory notice.
- **Privacy**: Demographic attributes are excluded from scoring; Placement Officer audit logs mask personal names and emails.
- **Responsiveness**: Mobile-first responsive layouts verified across mobile (`375px`), tablet (`768px`), and desktop (`1440px`).
