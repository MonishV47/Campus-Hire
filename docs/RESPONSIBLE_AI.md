# Responsible AI & Ethical Statement

## 1. Ethical Statement
CampusHire is a prototype designed to assist campus recruitment workflows. **It is not a validated hiring instrument and must not be used as the sole basis for hiring, rejection, or other consequential decisions.** Fairness, privacy, security, and human oversight remain the responsibilities of the institution and its users.

## 2. Responsible AI Safeguards Implemented
1. **Human-in-the-Loop Decisions**: Recruiters must inspect candidate evidence and record an explicit human status (`Shortlisted`, `Interview`, `Under Review`, `Declined`) with rationale. Automated rejection is prohibited.
2. **Advisory-Only UI Labeling**: Every `MatchResultCard` displays the notice: *"This score is advisory; human recruiters make all shortlist decisions. Scores do not represent a probability of hiring success."*
3. **Demographic Feature Exclusion**: The deterministic baseline scorer evaluates only job-derived tokens against resume text. Candidate names, colleges, age, and gender identifiers do not carry weight.
4. **Fairness Evaluation Workbench**: Placement officers can run controlled counterfactual pairs (`POST /api/officer/bias-check`) to audit score invariance.
5. **PII Minimization**: Placement Officer audit logs replace student names and emails with anonymized candidate codes (`CAND-STU-1`).
6. **Optional Semantic Analysis Caveats**: When Gemini semantic matching (`gemini-4-hydrogen`) is invoked, the system instruction prohibits using protected attributes, while documenting that LLM outputs can vary across phrasing and remain advisory.
