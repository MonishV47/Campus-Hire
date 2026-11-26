import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Briefcase,
  Check,
  FileText,
  Search,
  Upload,
} from 'lucide-react';
import { api } from '../lib/api.ts';
import type { Application, Job, MatchResult, User } from '../types.ts';
import { MatchResultCard } from './MatchResultCard.tsx';

interface StudentWorkspaceProps {
  user: User;
  onUserUpdated: (user: User) => void;
}

const STATUS_LABELS: Record<Application['status'], string> = {
  submitted: 'Submitted',
  under_review: 'Under Review',
  shortlisted: 'Shortlisted',
  interview: 'Interview Scheduled',
  declined: 'Not Selected',
};

const STATUS_TONES: Record<Application['status'], string> = {
  submitted: 'text-slate-700',
  under_review: 'text-amber-700',
  shortlisted: 'text-emerald-700',
  interview: 'text-blue-700',
  declined: 'text-rose-700',
};

export function StudentWorkspace({ user, onUserUpdated }: StudentWorkspaceProps) {
  const [tab, setTab] = useState<'jobs' | 'applications' | 'profile'>('jobs');
  const [jobs, setJobs] = useState<Job[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'Full-Time' | 'Internship' | 'Co-op'>('all');
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);

  // Apply & Advisory Match state
  const [resumeDraft, setResumeDraft] = useState(user.resumeText || '');
  const [coverNote, setCoverNote] = useState('');
  const [previewMatch, setPreviewMatch] = useState<MatchResult | null>(null);
  const [matchLoading, setMatchLoading] = useState(false);
  const [semanticLoading, setSemanticLoading] = useState(false);
  const [semanticError, setSemanticError] = useState<string | null>(null);
  const [applyLoading, setApplyLoading] = useState(false);
  const [applySuccess, setApplySuccess] = useState<string | null>(null);

  // Profile form state
  const [profName, setProfName] = useState(user.name);
  const [profUni, setProfUni] = useState(user.university || '');
  const [profDegree, setProfDegree] = useState(user.degree || '');
  const [profYear, setProfYear] = useState(user.graduationYear || '');
  const [profSkills, setProfSkills] = useState((user.skills || []).join(', '));
  const [profResume, setProfResume] = useState(user.resumeText || '');
  const [profStatus, setProfStatus] = useState<string | null>(null);
  const [profSaving, setProfSaving] = useState(false);

  useEffect(() => {
    setResumeDraft(user.resumeText || '');
    setProfName(user.name);
    setProfUni(user.university || '');
    setProfDegree(user.degree || '');
    setProfYear(user.graduationYear || '');
    setProfSkills((user.skills || []).join(', '));
    setProfResume(user.resumeText || '');
  }, [user]);

  async function loadData() {
    setLoading(true);
    setError(null);
    try {
      const [jobsRes, appsRes] = await Promise.all([
        api.listJobs({ status: 'open' }),
        api.listApplications(),
      ]);
      setJobs(jobsRes.jobs);
      setApplications(appsRes.applications);
      if (jobsRes.jobs.length > 0 && !selectedJobId) {
        setSelectedJobId(jobsRes.jobs[0].id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load portal data');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user.id]);

  const filteredJobs = jobs.filter((job) => {
    if (typeFilter !== 'all' && job.type !== typeFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        job.title.toLowerCase().includes(q) ||
        job.company.toLowerCase().includes(q) ||
        job.location.toLowerCase().includes(q) ||
        job.skills.some((s) => s.toLowerCase().includes(q))
      );
    }
    return true;
  });

  const selectedJob =
    filteredJobs.find((j) => j.id === selectedJobId) ||
    filteredJobs[0] ||
    null;

  const existingAppForSelected = selectedJob
    ? applications.find((a) => a.jobId === selectedJob.id)
    : undefined;

  async function handleCheckAdvisoryMatch() {
    if (!selectedJob) return;
    setMatchLoading(true);
    setSemanticError(null);
    setError(null);
    try {
      const res = await api.runMatch({
        resumeText: resumeDraft,
        jobDescription: `${selectedJob.title}\n${selectedJob.description}`,
        skills: selectedJob.skills,
      });
      setPreviewMatch(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to evaluate match');
    } finally {
      setMatchLoading(false);
    }
  }

  async function handleRunSemanticPreview() {
    if (!selectedJob) return;
    setSemanticLoading(true);
    setSemanticError(null);
    try {
      const res = await api.runSemanticMatch({
        resumeText: resumeDraft,
        jobDescription: `${selectedJob.title}\n${selectedJob.description}`,
        skills: selectedJob.skills,
      });
      setPreviewMatch(res);
    } catch (err) {
      setSemanticError(
        err instanceof Error ? err.message : 'AI semantic check failed'
      );
    } finally {
      setSemanticLoading(false);
    }
  }

  async function handleSubmitApplication(e: FormEvent) {
    e.preventDefault();
    if (!selectedJob) return;
    setApplyLoading(true);
    setApplySuccess(null);
    setError(null);
    try {
      const res = await api.submitApplication({
        jobId: selectedJob.id,
        resumeText: resumeDraft,
        coverNote,
      });
      setApplications((prev) => {
        const without = prev.filter((a) => a.id !== res.application.id);
        return [res.application, ...without];
      });
      setPreviewMatch(res.application.matchResult);
      setApplySuccess(
        `Application recorded for ${selectedJob.title} at ${selectedJob.company}.`
      );
      setCoverNote('');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to submit application'
      );
    } finally {
      setApplyLoading(false);
    }
  }

  function handleResumeFileUpload(
    e: ChangeEvent<HTMLInputElement>,
    target: 'draft' | 'profile'
  ) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 200_000) {
      setError('Resume text file must be under 200 KB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      if (target === 'draft') {
        setResumeDraft(text);
      } else {
        setProfResume(text);
      }
    };
    reader.readAsText(file);
  }

  async function handleSaveProfile(e: FormEvent) {
    e.preventDefault();
    setProfSaving(true);
    setProfStatus(null);
    setError(null);
    try {
      const parsedSkills = profSkills
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const res = await api.updateProfile({
        name: profName,
        university: profUni,
        degree: profDegree,
        graduationYear: profYear,
        skills: parsedSkills,
        resumeText: profResume,
      });
      onUserUpdated(res.user);
      setProfStatus('Profile and resume saved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save profile');
    } finally {
      setProfSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">
            Student Placement Portal
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Browse verified campus openings, preview advisory keyword alignment, and track your applications.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Student workspace views"
          className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'jobs'}
            onClick={() => setTab('jobs')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              tab === 'jobs'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Browse Openings ({jobs.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'applications'}
            onClick={() => setTab('applications')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              tab === 'applications'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            My Applications ({applications.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'profile'}
            onClick={() => setTab('profile')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              tab === 'profile'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            My Profile & Resume
          </button>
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

      {tab === 'jobs' && (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search title, company, location, or skill..."
                aria-label="Search job openings"
                className="w-full rounded-md border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200 self-start">
              {(['all', 'Full-Time', 'Internship', 'Co-op'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTypeFilter(t)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    typeFilter === t
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {t === 'all' ? 'All Roles' : t}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-5 space-y-3">
                {[1, 2, 3].map((n) => (
                  <div
                    key={n}
                    className="h-24 rounded-lg border border-slate-200 bg-white animate-pulse"
                  />
                ))}
              </div>
              <div className="lg:col-span-7 h-80 rounded-lg border border-slate-200 bg-white animate-pulse" />
            </div>
          ) : filteredJobs.length === 0 ? (
            <div className="rounded-lg border border-slate-200 bg-white p-10 text-center space-y-2">
              <Briefcase className="w-6 h-6 text-slate-400 mx-auto" />
              <p className="text-sm font-medium text-slate-900">
                No open positions match your current filter
              </p>
              <p className="text-xs text-slate-500">
                Try clearing your search keyword or switching job type filters.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-5 space-y-2.5">
                {filteredJobs.map((job) => {
                  const isSelected = selectedJob?.id === job.id;
                  const alreadyApplied = applications.some(
                    (a) => a.jobId === job.id
                  );
                  return (
                    <button
                      key={job.id}
                      type="button"
                      onClick={() => {
                        setSelectedJobId(job.id);
                        setPreviewMatch(null);
                        setApplySuccess(null);
                        setSemanticError(null);
                      }}
                      className={`w-full text-left rounded-lg border p-4 transition-colors cursor-pointer ${
                        isSelected
                          ? 'border-blue-700 bg-blue-50/40'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-semibold text-slate-900">
                          {job.title}
                        </h3>
                        {alreadyApplied && (
                          <span className="text-xs font-medium text-emerald-700 whitespace-nowrap shrink-0">
                            Applied
                          </span>
                        )}
                      </div>
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600">
                        <span className="font-medium text-slate-800">
                          {job.company}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{job.location}</span>
                        <span aria-hidden="true">·</span>
                        <span>{job.type}</span>
                      </div>
                      <div className="mt-2 text-xs text-slate-500 font-mono truncate">
                        {job.skills.join(' / ')}
                      </div>
                    </button>
                  );
                })}
              </div>

              {selectedJob && (
                <div className="lg:col-span-7 space-y-5">
                  <div className="rounded-lg border border-slate-200 bg-white p-6 space-y-5">
                    <div className="border-b border-slate-100 pb-4">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-1">
                        <span className="font-medium text-slate-700">
                          {selectedJob.company}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{selectedJob.location}</span>
                        <span aria-hidden="true">·</span>
                        <span>{selectedJob.type}</span>
                        {selectedJob.salaryRange && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono">
                              {selectedJob.salaryRange}
                            </span>
                          </>
                        )}
                      </div>
                      <h3 className="text-xl font-semibold text-slate-900">
                        {selectedJob.title}
                      </h3>
                    </div>

                    <div>
                      <h4 className="text-xs font-semibold text-slate-700 mb-1.5">
                        Role Description
                      </h4>
                      <p className="text-sm leading-relaxed text-slate-700">
                        {selectedJob.description}
                      </p>
                    </div>

                    <div>
                      <h4 className="text-xs font-semibold text-slate-700 mb-2">
                        Required Technical Skills
                      </h4>
                      <div className="flex flex-wrap gap-1.5">
                        {selectedJob.skills.map((skill) => (
                          <code
                            key={skill}
                            className="font-mono text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-800 border border-slate-200"
                          >
                            {skill}
                          </code>
                        ))}
                      </div>
                    </div>

                    <form
                      onSubmit={handleSubmitApplication}
                      className="border-t border-slate-200 pt-5 space-y-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label
                          htmlFor="student-resume-draft"
                          className="text-sm font-semibold text-slate-900"
                        >
                          Resume Text for Application
                        </label>
                        <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer">
                          <Upload className="w-3.5 h-3.5" />
                          <span>Import .txt / .md</span>
                          <input
                            type="file"
                            accept=".txt,.md,text/plain"
                            onChange={(e) => handleResumeFileUpload(e, 'draft')}
                            className="sr-only"
                          />
                        </label>
                      </div>

                      <textarea
                        id="student-resume-draft"
                        rows={6}
                        required
                        value={resumeDraft}
                        onChange={(e) => setResumeDraft(e.target.value)}
                        placeholder="Paste or edit your resume text (minimum 20 characters)..."
                        className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm font-mono text-slate-900 focus:border-blue-700 focus:outline-none"
                      />

                      <div>
                        <label
                          htmlFor="student-cover-note"
                          className="block text-xs font-medium text-slate-700 mb-1"
                        >
                          Short Note to Recruiter (Optional)
                        </label>
                        <input
                          id="student-cover-note"
                          type="text"
                          value={coverNote}
                          onChange={(e) => setCoverNote(e.target.value)}
                          placeholder="Highlight relevant coursework or capstone projects..."
                          className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
                        />
                      </div>

                      {applySuccess && (
                        <div className="flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
                          <Check className="w-4 h-4 shrink-0" />
                          <span>{applySuccess}</span>
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                        <button
                          type="button"
                          onClick={handleCheckAdvisoryMatch}
                          disabled={matchLoading || resumeDraft.trim().length < 20}
                          className="px-4 py-2 text-xs font-medium rounded-md border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 disabled:opacity-50 transition-colors cursor-pointer"
                        >
                          {matchLoading
                            ? 'Evaluating...'
                            : 'Preview Advisory Match'}
                        </button>

                        <button
                          type="submit"
                          disabled={applyLoading || resumeDraft.trim().length < 20}
                          className="px-5 py-2 text-xs font-semibold rounded-md bg-blue-800 text-white hover:bg-blue-900 disabled:opacity-50 transition-colors cursor-pointer"
                        >
                          {applyLoading
                            ? 'Submitting...'
                            : existingAppForSelected
                              ? 'Update Application'
                              : 'Submit Application'}
                        </button>
                      </div>
                    </form>
                  </div>

                  {previewMatch && (
                    <MatchResultCard
                      result={previewMatch}
                      onRunSemantic={handleRunSemanticPreview}
                      semanticLoading={semanticLoading}
                      semanticError={semanticError}
                    />
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {tab === 'applications' && (
        <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
          {applications.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <FileText className="w-6 h-6 text-slate-400 mx-auto" />
              <p className="text-sm font-medium text-slate-900">
                You have not submitted any applications yet
              </p>
              <button
                type="button"
                onClick={() => setTab('jobs')}
                className="mt-2 px-4 py-2 text-xs font-medium rounded-md bg-blue-800 text-white hover:bg-blue-900 cursor-pointer"
              >
                Browse Open Roles
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4">Role & Company</th>
                    <th className="py-3 px-4">Submitted</th>
                    <th className="py-3 px-4 text-right">Advisory Score</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Recruiter Note</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {applications.map((app) => (
                    <tr key={app.id} className="hover:bg-slate-50/60">
                      <td className="py-3.5 px-4">
                        <div className="font-medium text-slate-900">
                          {app.jobTitle}
                        </div>
                        <div className="text-xs text-slate-500">
                          {app.company}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 font-mono tabular-nums whitespace-nowrap">
                        {new Date(app.submittedAt).toLocaleDateString()}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-semibold tabular-nums text-slate-900">
                        {app.matchResult.score}%
                      </td>
                      <td
                        className={`py-3.5 px-4 text-xs font-semibold whitespace-nowrap ${STATUS_TONES[app.status]}`}
                      >
                        {STATUS_LABELS[app.status]}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 max-w-xs">
                        {app.decisionNote || 'Pending human review'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab === 'profile' && (
        <form
          onSubmit={handleSaveProfile}
          className="rounded-lg border border-slate-200 bg-white p-6 space-y-5 max-w-3xl"
        >
          <div className="border-b border-slate-100 pb-4">
            <h3 className="text-base font-semibold text-slate-900">
              Candidate Profile & Master Resume
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Responsible AI Policy: Your name, college identifier, and personal details are never used as scoring features by the resume matcher.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Full Name
              </label>
              <input
                type="text"
                required
                value={profName}
                onChange={(e) => setProfName(e.target.value)}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                University / Institute
              </label>
              <input
                type="text"
                value={profUni}
                onChange={(e) => setProfUni(e.target.value)}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Degree Program
              </label>
              <input
                type="text"
                value={profDegree}
                onChange={(e) => setProfDegree(e.target.value)}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Graduation Year
              </label>
              <input
                type="text"
                value={profYear}
                onChange={(e) => setProfYear(e.target.value)}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Core Technical Skills (comma-separated)
            </label>
            <input
              type="text"
              value={profSkills}
              onChange={(e) => setProfSkills(e.target.value)}
              placeholder="TypeScript, React, Node.js, SQL, Docker"
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-medium text-slate-700">
                Master Resume Text
              </label>
              <label className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-800 hover:underline cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>Load from .txt / .md</span>
                <input
                  type="file"
                  accept=".txt,.md,text/plain"
                  onChange={(e) => handleResumeFileUpload(e, 'profile')}
                  className="sr-only"
                />
              </label>
            </div>
            <textarea
              rows={8}
              value={profResume}
              onChange={(e) => setProfResume(e.target.value)}
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm font-mono text-slate-900 focus:border-blue-700 focus:outline-none"
            />
          </div>

          {profStatus && (
            <p className="text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-md px-3 py-2">
              {profStatus}
            </p>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={profSaving}
              className="px-5 py-2 text-xs font-semibold rounded-md bg-blue-800 text-white hover:bg-blue-900 disabled:opacity-50 transition-colors cursor-pointer"
            >
              {profSaving ? 'Saving...' : 'Save Profile'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
