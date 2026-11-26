import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Upload } from 'lucide-react';
import { api } from '../lib/api.ts';
import type { MatchResult } from '../types.ts';
import { MatchResultCard } from './MatchResultCard.tsx';

const SAMPLE_RESUME = `Candidate Resume — Software Engineering Track
Technical Skills: TypeScript, React, Node.js, Express, PostgreSQL, SQL, Docker, Git, REST APIs, Vitest, Jest.
Experience & Projects:
- Built a full-stack campus placement portal using React, Tailwind CSS, Express, and Zod validation.
- Containerized backend API services using Docker and configured GitHub Actions CI workflows.
- Wrote automated unit and API integration tests reaching 80% coverage on matching logic.`;

const SAMPLE_JOB = `Associate Full-Stack Software Engineer
We are looking for a graduate engineer experienced with TypeScript, React, Node.js, Express, SQL databases, REST API design, Docker containers, and automated testing (Jest or Vitest). Familiarity with CI/CD workflows is a strong plus.`;

export function MatchLabView() {
  const [resumeText, setResumeText] = useState(SAMPLE_RESUME);
  const [jobDescription, setJobDescription] = useState(SAMPLE_JOB);
  const [skillsInput, setSkillsInput] = useState(
    'TypeScript, React, Node.js, Express, SQL, Docker'
  );
  const [result, setResult] = useState<MatchResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [semanticLoading, setSemanticLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [semanticError, setSemanticError] = useState<string | null>(null);

  async function handleBaselineMatch(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSemanticError(null);
    try {
      const skills = skillsInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const res = await api.runMatch({
        resumeText,
        jobDescription,
        skills: skills.length > 0 ? skills : undefined,
      });
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Match evaluation failed');
    } finally {
      setLoading(false);
    }
  }

  async function handleSemanticMatch() {
    setSemanticLoading(true);
    setSemanticError(null);
    try {
      const skills = skillsInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const res = await api.runSemanticMatch({
        resumeText,
        jobDescription,
        skills: skills.length > 0 ? skills : undefined,
      });
      setResult(res);
    } catch (err) {
      setSemanticError(
        err instanceof Error ? err.message : 'AI semantic check failed'
      );
    } finally {
      setSemanticLoading(false);
    }
  }

  function handleFileImport(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 200_000) {
      setError('Uploaded text file must be under 200 KB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setResumeText(reader.result);
      }
    };
    reader.readAsText(file);
  }

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 pb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">
            Explainable Resume Match Lab
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Compare any resume against a job description using the deterministic term-overlap baseline and optional Gemini semantic analysis.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setResumeText(SAMPLE_RESUME);
            setJobDescription(SAMPLE_JOB);
            setSkillsInput('TypeScript, React, Node.js, Express, SQL, Docker');
            setError(null);
            setSemanticError(null);
          }}
          className="px-3.5 py-2 text-xs font-medium rounded-md border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          Load Sample Pair
        </button>
      </div>

      <form onSubmit={handleBaselineMatch} className="space-y-5">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-3">
            <div className="flex items-center justify-between">
              <label
                htmlFor="lab-resume"
                className="text-sm font-semibold text-slate-900"
              >
                Candidate Resume Text
              </label>
              <label className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-800 hover:underline cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>Import .txt / .md</span>
                <input
                  type="file"
                  accept=".txt,.md,text/plain"
                  onChange={handleFileImport}
                  className="sr-only"
                />
              </label>
            </div>
            <textarea
              id="lab-resume"
              rows={9}
              value={resumeText}
              onChange={(e) => setResumeText(e.target.value)}
              placeholder="Paste candidate resume text (minimum 20 characters)..."
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-xs font-mono text-slate-900 focus:border-blue-700 focus:outline-none"
            />
            <p className="text-xs text-slate-500 font-mono tabular-nums">
              {resumeText.trim().length} / 50,000 characters
            </p>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-3">
            <label
              htmlFor="lab-jd"
              className="block text-sm font-semibold text-slate-900"
            >
              Job Description Text
            </label>
            <textarea
              id="lab-jd"
              rows={6}
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder="Paste job description text (minimum 20 characters)..."
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-xs font-mono text-slate-900 focus:border-blue-700 focus:outline-none"
            />

            <div>
              <label
                htmlFor="lab-skills"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Weighted Core Skills (optional, comma-separated)
              </label>
              <input
                id="lab-skills"
                type="text"
                value={skillsInput}
                onChange={(e) => setSkillsInput(e.target.value)}
                placeholder="TypeScript, React, SQL, Docker"
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-xs font-mono text-slate-900 focus:border-blue-700 focus:outline-none"
              />
            </div>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
          >
            {error}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={loading}
            className="px-5 py-2.5 text-xs font-semibold rounded-md bg-blue-800 text-white hover:bg-blue-900 disabled:opacity-50 transition-colors cursor-pointer"
          >
            {loading ? 'Scoring...' : 'Run Baseline Match'}
          </button>

          <button
            type="button"
            onClick={handleSemanticMatch}
            disabled={semanticLoading}
            className="px-5 py-2.5 text-xs font-semibold rounded-md border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 disabled:opacity-50 transition-colors cursor-pointer"
          >
            {semanticLoading
              ? 'Analyzing with Gemini...'
              : 'Run Baseline + Gemini Semantic Match'}
          </button>
        </div>
      </form>

      {result && (
        <MatchResultCard
          result={result}
          onRunSemantic={!result.semanticAnalysis ? handleSemanticMatch : undefined}
          semanticLoading={semanticLoading}
          semanticError={semanticError}
        />
      )}
    </div>
  );
}
