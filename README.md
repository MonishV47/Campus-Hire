# CampusHire — Placement Portal with AI Resume Matcher

CampusHire is a responsive, full-stack web application built for university placement cells, students, and campus recruiters. It combines job-posting workflows, application tracking, role-based access control, and an explainable resume-to-job matching engine—while keeping human recruiters as the sole decision-makers.

---

## Key Features

### 1. Role-Aware Workspaces
- **Student Portal (`FR-01`, `FR-02`, `FR-03`)**
  - Browse and filter open campus roles (`Full-Time`, `Internship`, `Co-op`) by keyword, location, or skill.
  - Maintain candidate profile and master resume (with `.txt` / `.md` file import).
  - Preview an advisory match score and matched/missing terms before submitting an application.
  - Track submitted applications alongside human recruiter review notes.
- **Recruiter Console (`FR-04`, `FR-05`, `FR-08`)**
  - Publish new job openings and toggle job status (`Open` / `Closed`).
  - Filter and sort ranked applicants by job, status, minimum score, or submission date.
  - Inspect explainable match evidence (matched terms, missing terms, and optional Gemini AI semantic analysis).
  - Record explicit human shortlist/interview/decline decisions with documented rationale.
- **Placement Officer Oversight (`FR-09`, `FR-10`)**
  - View recruitment pipeline metrics across all openings.
  - Audit PII-minimized human decision logs (candidate identities masked as `CAND-*` codes).
  - Run controlled counterfactual bias checks across candidate name, institution, and gender-coded phrasing pairs.
  - Monitor live API health (`/api/health`) and service latency/error metrics (`/api/metrics`).

### 2. Explainable Two-Tier Matching Service (`FR-06`, `FR-07`)
- **Deterministic Baseline (`baseline-overlap-v1`)**: Tokenizes normalized technical terms (preserving tokens like `C++`, `C#`, `Node.js`), removes noisy filler words, computes transparent keyword overlap (weighted `60%` explicit required skills + `40%` full job description when skills are specified), and lists exact `matchedTerms` and `missingTerms`.
- **Optional Gemini Semantic Check (`gemini-4-hydrogen`)**: Server-side integration via `@google/genai` that evaluates equivalent phrasing, project evidence strengths, and skill gaps in structured JSON while explicitly ignoring names, gender, age, and institution prestige.
- **Advisory Notice**: Every match display explicitly states that scores are advisory and never a probability of hiring success.

---

## Tech Stack

- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Lucide Icons
- **Backend**: Node.js 22, Express 4, Zod input validation, HMAC-SHA256 session tokens, scrypt password hashing
- **AI Integration**: `@google/genai` (server-side only via `/api/match/semantic` and `/api/applications/:id/semantic-match`)
- **Persistence**: File-backed JSON store (`data/campushire.json`) with pre-seeded synthetic campus data and isolated in-memory mode for tests
- **Testing & Quality**: Vitest, Supertest, TypeScript strict check (`tsc --noEmit`)
- **DevOps**: GitHub Actions CI (`.github/workflows/ci.yml`), `Dockerfile`, `docker-compose.yml`

---

## Repository Structure

```text
campushire/
├── .github/
│   └── workflows/
│       └── ci.yml                  # GitHub Actions CI (lint, test, build)
├── docs/
│   ├── RESPONSIBLE_AI.md           # Ethical statement & fairness safeguards
│   ├── SRS.md                      # Functional & non-functional requirements
│   └── TEST_CASES.md               # Verification matrix (TC-01 to TC-12)
├── server/
│   ├── middleware/
│   │   ├── auth.ts                 # HMAC tokens, scrypt hashing, RBAC, rate limiter
│   │   └── validation.ts           # Zod request schemas
│   ├── routes/
│   │   ├── applications.ts         # Application submission & human decision routes
│   │   ├── auth.ts                 # Login, register, demo role switch, profile
│   │   ├── health.ts               # /api/health and /api/metrics
│   │   ├── jobs.ts                 # Job listing & management routes
│   │   ├── match.ts                # /api/match & /api/match/semantic
│   │   └── officer.ts              # Oversight overview & counterfactual bias check
│   ├── services/
│   │   ├── matcher.ts              # Baseline term-overlap + Gemini semantic matcher
│   │   └── store.ts                # Persistent JSON repository + synthetic seed data
│   ├── tests/
│   │   ├── api.test.ts             # Supertest API integration tests (TC-01..TC-08)
│   │   └── matcher.test.ts         # Unit tests for scoring & validation
│   └── app.ts                      # Express application factory
├── src/
│   ├── components/
│   │   ├── AuthModal.tsx           # Sign in, register, and quick demo role switch
│   │   ├── BiasAndHealthView.tsx   # Fairness audit workbench & API health telemetry
│   │   ├── DocsAndEthicsView.tsx   # In-app SRS, test matrix, and ethical statement
│   │   ├── MatchLabView.tsx        # Interactive resume-vs-JD playground
│   │   ├── MatchResultCard.tsx     # Explainable match output card
│   │   ├── OfficerWorkspace.tsx    # Placement officer oversight dashboard
│   │   ├── RecruiterWorkspace.tsx  # Job postings & applicant review queue
│   │   └── StudentWorkspace.tsx    # Job browser, profile/resume editor, tracker
│   ├── lib/
│   │   └── api.ts                  # Typed client API wrapper
│   ├── App.tsx                     # Responsive navigation shell & role router
│   ├── index.css                   # Tailwind v4 configuration & typography tokens
│   ├── main.tsx                    # React entry point
│   └── types.ts                    # Shared TypeScript interfaces
├── Dockerfile                      # Production Alpine container with healthcheck
├── docker-compose.yml              # Local container orchestration
├── package.json
├── server.ts                       # Full-stack Express + Vite server (port 3000)
└── tsconfig.json
```

---

## Local Setup & Development

### Prerequisites
- **Node.js 20+** (Node 22 recommended)
- **npm 10+**

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env` if running outside AI Studio:
```bash
cp .env.example .env
```
| Variable | Required | Description |
| :--- | :--- | :--- |
| `PORT` | No | Server port (defaults to `3000`) |
| `GEMINI_API_KEY` | Optional | Enables optional AI semantic matching (`gemini-4-hydrogen`). Deterministic baseline matching works without it. |
| `SESSION_SECRET` | Optional | HMAC signing secret for auth tokens (auto-generated in dev if omitted). |

> **Security note:** Never commit `.env` files or API keys to GitHub.

### 3. Start the Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser. The app launches with a pre-seeded synthetic sandbox and instant role switching across **Student**, **Recruiter**, and **Placement Officer**.

---

## Testing & Verification

Run TypeScript typechecking, Vitest unit/integration tests, and production build:
```bash
# TypeScript static check
npm run lint

# Run unit & Supertest API integration tests
npm test

# Build production client bundle
npm run build
```

---

## Docker Deployment

Build and run the containerized application:
```bash
docker compose up --build
```
Or build directly with Docker:
```bash
docker build -t campushire .
docker run -p 3000:3000 -e GEMINI_API_KEY=your_key campushire
```
Verify container health at [http://localhost:3000/api/health](http://localhost:3000/api/health).

---

## API Reference

| Method | Endpoint | Auth / Role | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Health check & matcher version |
| `GET` | `/api/metrics` | Public | Request counts, latency, error metrics |
| `POST` | `/api/auth/demo-login` | Public | Issue demo token (`student`, `recruiter`, `officer`) |
| `POST` | `/api/auth/login` | Public | Email/password sign-in |
| `POST` | `/api/auth/register` | Public | Register new user account |
| `GET` | `/api/auth/me` | Authenticated | Get current user profile |
| `PATCH` | `/api/auth/profile` | Authenticated | Update profile & master resume (`FR-01`) |
| `GET` | `/api/jobs` | Public | List/filter job openings (`FR-02`) |
| `POST` | `/api/jobs` | Recruiter / Officer | Create job posting (`FR-04`) |
| `PATCH` | `/api/jobs/:id` | Recruiter / Officer | Edit or close/reopen job posting (`FR-04`) |
| `GET` | `/api/applications` | Authenticated | Student's own apps, or Recruiter/Officer ranked queue (`FR-05`, `FR-08`) |
| `POST` | `/api/applications` | Student | Submit application with auto-computed baseline score (`FR-03`) |
| `PATCH` | `/api/applications/:id/decision` | Recruiter / Officer | Record human shortlist/interview/decline decision |
| `POST` | `/api/applications/:id/semantic-match` | Authenticated | Run Gemini semantic evaluation on an application |
| `POST` | `/api/match` | Public (Rate-limited) | Run baseline term-overlap matching (`FR-06`, `FR-07`) |
| `POST` | `/api/match/semantic` | Public (Rate-limited) | Run baseline + Gemini semantic matching |
| `GET` | `/api/officer/overview` | Officer | Pipeline metrics & PII-minimized audit log (`FR-09`) |
| `POST` | `/api/officer/bias-check` | Officer / Recruiter | Run controlled counterfactual bias evaluation |

---

## Pushing to GitHub

To push this project to your own GitHub repository:

```bash
# 1. Verify status (a clean local commit is already initialized)
git status

# 2. Create a new empty repository on GitHub (e.g., https://github.com/<username>/campushire)
# 3. Link the remote and push
git remote add origin https://github.com/<username>/campushire.git
git branch -M main
git push -u origin main
```

---

## Responsible AI Disclaimer
CampusHire is an academic and engineering prototype. Matching scores highlight keyword overlap and optional semantic evidence to help prioritize human review. They are **not** validated predictors of job performance and **must never** be used for automated rejection or hiring decisions without human evaluation.
