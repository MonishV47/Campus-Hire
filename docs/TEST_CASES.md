# Test Case Matrix & Evaluation Plan

## Automated Test Suite
Run all unit and API integration tests with:
```bash
npm test
```

## Verification Matrix (TC-01 to TC-12)
| ID | Test Case | Expected Outcome | Verification Method |
| :--- | :--- | :--- | :--- |
| **TC-01** | Submit valid job posting | Job saved and visible (`201`) | `server/tests/api.test.ts` |
| **TC-02** | Submit posting with missing title | Validation error (`400`) | `server/tests/api.test.ts` |
| **TC-03** | Submit valid application | Application recorded (`201`) | `server/tests/api.test.ts` |
| **TC-04** | Match resume with job text | Score, matched terms, explanation returned (`200`) | `server/tests/matcher.test.ts` & `api.test.ts` |
| **TC-05** | Send empty resume text | `400` Zod validation error | `server/tests/matcher.test.ts` & `api.test.ts` |
| **TC-06** | Use oversized input | Rejected safely (`400` / `413`) | `server/tests/api.test.ts` |
| **TC-07** | Student attempts recruiter-only endpoint | Access denied (`403`) | `server/tests/api.test.ts` |
| **TC-08** | Recruiter views candidate list | Authorized list returned (`200`) | `server/tests/api.test.ts` |
| **TC-09** | Open portal in browser | Responsive UI loads without errors | Browser verification |
| **TC-10** | Match result display | Score, evidence, and advisory notice shown | `MatchResultCard.tsx` |
| **TC-11** | CI test job | GitHub Actions passes lint, test, build | `.github/workflows/ci.yml` |
| **TC-12** | Container start | Docker container passes `/api/health` | `Dockerfile` |

## Counterfactual Bias Verification
Run `POST /api/officer/bias-check` (or use the **Bias & Health** tab in the UI) to verify 0% score delta across controlled pairs varying candidate names, institution identifiers, and gender-coded phrasing.
