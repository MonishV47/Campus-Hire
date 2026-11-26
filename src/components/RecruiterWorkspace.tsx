import { useEffect, useState, type FormEvent } from 'react';
import { Check, Plus, Users } from 'lucide-react';
import { api } from '../lib/api.ts';
import type { Application, ApplicationStatus, Job, JobType, User } from '../types.ts';
import { MatchResultCard } from './MatchResultCard.tsx';

interface RecruiterWorkspaceProps {
  user: User;
}

const STATUS_LABEL: Record<ApplicationStatus, string> = {
  submitted: 'Submitted',
  under_review: 'Under Review',
  shortlisted: 'Shortlisted',
  interview: 'Interview',
  declined: 'Declined',
};

export function RecruiterWorkspace({ user }: RecruiterWorkspaceProps) {
  const [tab, setTab] = useState<'applicants' | 'jobs'>('applicants');
  const [jobs, setJobs] = useState<Job[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Applicant filters (FR-08)
  const [filterJobId, setFilterJobId] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [sortOrder, setSortOrder] = useState<'score' | 'recent' | 'score_asc'>('score');
  const [minScore, setMinScore] = useState<number>(0);
  const [selectedAppId, setSelectedAppId] = useState<string | null>(null);

  // Human decision form
  const [decisionStatus, setDecisionStatus] = useState<ApplicationStatus>('shortlisted');
  const [decisionNote, setDecisionNote] = useState('');
  const [savingDecision, setSavingDecision] = useState(false);
  const [decisionSavedMsg, setDecisionSavedMsg] = useState<string | null>(null);

  // Semantic check on applicant
  const [semanticLoading, setSemanticLoading] = useState(false);
  const [semanticError, setSemanticError] = useState<string | null>(null);

  // Create job form (FR-04)
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [jobTitle, setJobTitle] = useState('');
  const [jobCompany, setJobCompany] = useState(user.company || 'Veridian Systems');
  const [jobLocation, setJobLocation] = useState('');
  const [jobType, setJobType] = useState<JobType>('Full-Time');
  const [jobSalary, setJobSalary] = useState('');
  const [jobSkills, setJobSkills] = useState('');
  const [jobDesc, setJobDesc] = useState('');
  const [creatingJob, setCreatingJob] = useState(false);

  async function loadAll() {
    setLoading(true);
    setError(null);
    try {
      const [jobsRes, appsRes] = await Promise.all([
        api.listJobs(),
        api.listApplications({
          jobId: filterJobId,
          status: filterStatus,
          minScore,
          sort: sortOrder,
        }),
      ]);
      setJobs(jobsRes.jobs);
      setApplications(appsRes.applications);
      if (appsRes.applications.length > 0) {
        const stillExists = appsRes.applications.find(
          (a) => a.id === selectedAppId
        );
        const target = stillExists || appsRes.applications[0];
        setSelectedAppId(target.id);
        setDecisionStatus(target.status);
        setDecisionNote(target.decisionNote || '');
      } else {
        setSelectedAppId(null);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load recruiter workspace'
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterJobId, filterStatus, sortOrder, minScore, user.id]);

  const selectedApp =
    applications.find((a) => a.id === selectedAppId) || applications[0] || null;

  async function handleSaveDecision(e: FormEvent) {
    e.preventDefault();
    if (!selectedApp) return;
    setSavingDecision(true);
    setDecisionSavedMsg(null);
    setError(null);
    try {
      const res = await api.decideApplication(selectedApp.id, {
        status: decisionStatus,
        decisionNote,
      });
      setApplications((prev) =>
        prev.map((a) => (a.id === res.application.id ? res.application : a))
      );
      setDecisionSavedMsg('Human review decision recorded.');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to save decision'
      );
    } finally {
      setSavingDecision(false);
    }
  }

  async function handleRunApplicantSemantic() {
    if (!selectedApp) return;
    setSemanticLoading(true);
    setSemanticError(null);
    try {
      const res = await api.runApplicationSemanticMatch(selectedApp.id);
      setApplications((prev) =>
        prev.map((a) => (a.id === res.application.id ? res.application : a))
      );
    } catch (err) {
      setSemanticError(
        err instanceof Error ? err.message : 'AI semantic check failed'
      );
    } finally {
      setSemanticLoading(false);
    }
  }

  async function handleCreateJob(e: FormEvent) {
    e.preventDefault();
    setCreatingJob(true);
    setError(null);
    try {
      const skillsArray = jobSkills
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const res = await api.createJob({
        title: jobTitle,
        company: jobCompany,
        location: jobLocation,
        type: jobType,
        salaryRange: jobSalary || undefined,
        description: jobDesc,
        skills: skillsArray,
      });
      setJobs((prev) => [res.job, ...prev]);
      setShowCreateForm(false);
      setJobTitle('');
      setJobLocation('');
      setJobSalary('');
      setJobSkills('');
      setJobDesc('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create job');
    } finally {
      setCreatingJob(false);
    }
  }

  async function handleToggleJobStatus(job: Job) {
    setError(null);
    try {
      const nextStatus = job.status === 'open' ? 'closed' : 'open';
      const res = await api.updateJob(job.id, { status: nextStatus });
      setJobs((prev) => prev.map((j) => (j.id === job.id ? res.job : j)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update job');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">
            Recruiter Review Console
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Compare ranked applicants with explainable keyword evidence and record human shortlist decisions.
          </p>
        </div>

        <div
          role="tablist"
          className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'applicants'}
            onClick={() => setTab('applicants')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              tab === 'applicants'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Applicant Review ({applications.length})
          </button>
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
            Manage Job Postings ({jobs.length})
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

      {tab === 'applicants' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 rounded-lg border border-slate-200 bg-white p-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Filter by Job
              </label>
              <select
                value={filterJobId}
                onChange={(e) => setFilterJobId(e.target.value)}
                className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900 bg-white focus:border-blue-700 focus:outline-none"
              >
                <option value="all">All Job Postings</option>
                {jobs.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.title} ({j.company})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Decision Status
              </label>
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900 bg-white focus:border-blue-700 focus:outline-none"
              >
                <option value="all">All Statuses</option>
                <option value="submitted">Submitted</option>
                <option value="under_review">Under Review</option>
                <option value="shortlisted">Shortlisted</option>
                <option value="interview">Interview</option>
                <option value="declined">Declined</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Sort Order
              </label>
              <select
                value={sortOrder}
                onChange={(e) =>
                  setSortOrder(e.target.value as 'score' | 'recent' | 'score_asc')
                }
                className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900 bg-white focus:border-blue-700 focus:outline-none"
              >
                <option value="score">Advisory Score (High to Low)</option>
                <option value="recent">Submission Date (Newest)</option>
                <option value="score_asc">Advisory Score (Low to High)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Minimum Advisory Score ({minScore}%)
              </label>
              <input
                type="range"
                min={0}
                max={90}
                step={10}
                value={minScore}
                onChange={(e) => setMinScore(Number(e.target.value))}
                className="w-full accent-blue-800 mt-1.5 cursor-pointer"
              />
            </div>
          </div>

          {loading ? (
            <div className="h-64 rounded-lg border border-slate-200 bg-white animate-pulse" />
          ) : applications.length === 0 ? (
            <div className="rounded-lg border border-slate-200 bg-white p-10 text-center space-y-2">
              <Users className="w-6 h-6 text-slate-400 mx-auto" />
              <p className="text-sm font-medium text-slate-900">
                No applicants match the current filters
              </p>
              <button
                type="button"
                onClick={() => {
                  setFilterJobId('all');
                  setFilterStatus('all');
                  setMinScore(0);
                }}
                className="px-3.5 py-1.5 text-xs font-medium rounded-md border border-slate-300 text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-5 space-y-2.5">
                {applications.map((app) => {
                  const isSelected = selectedApp?.id === app.id;
                  return (
                    <button
                      key={app.id}
                      type="button"
                      onClick={() => {
                        setSelectedAppId(app.id);
                        setDecisionStatus(app.status);
                        setDecisionNote(app.decisionNote || '');
                        setDecisionSavedMsg(null);
                        setSemanticError(null);
                      }}
                      className={`w-full text-left rounded-lg border p-4 transition-colors cursor-pointer ${
                        isSelected
                          ? 'border-blue-700 bg-blue-50/40'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="text-sm font-semibold text-slate-900">
                          {app.studentName}
                        </h3>
                        <span className="font-mono text-sm font-semibold tabular-nums text-blue-800">
                          {app.matchResult.score}%
                        </span>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600">
                        <span>{app.jobTitle}</span>
                        <span aria-hidden="true">·</span>
                        <span>{STATUS_LABEL[app.status]}</span>
                      </div>
                      {app.studentDegree && (
                        <p className="mt-1 text-xs text-slate-500">
                          {app.studentDegree}
                          {app.studentGraduationYear
                            ? ` · Class of ${app.studentGraduationYear}`
                            : ''}
                        </p>
                      )}
                    </button>
                  );
                })}
              </div>

              {selectedApp && (
                <div className="lg:col-span-7 space-y-5">
                  <MatchResultCard
                    result={selectedApp.matchResult}
                    onRunSemantic={handleRunApplicantSemantic}
                    semanticLoading={semanticLoading}
                    semanticError={semanticError}
                  />

                  <section className="rounded-lg border border-slate-200 bg-white p-5 space-y-4">
                    <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-100 pb-3">
                      <div>
                        <h3 className="text-base font-semibold text-slate-900">
                          Candidate Evidence & Resume
                        </h3>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {selectedApp.studentName} · Applied{' '}
                          {new Date(selectedApp.submittedAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>

                    {selectedApp.coverNote && (
                      <div>
                        <h4 className="text-xs font-semibold text-slate-700 mb-1">
                          Applicant Note
                        </h4>
                        <p className="text-sm text-slate-700 bg-slate-50 border border-slate-200 rounded-md p-3">
                          {selectedApp.coverNote}
                        </p>
                      </div>
                    )}

                    <div>
                      <h4 className="text-xs font-semibold text-slate-700 mb-1">
                        Submitted Resume Content
                      </h4>
                      <pre className="whitespace-pre-wrap font-mono text-xs text-slate-800 bg-slate-50 border border-slate-200 rounded-md p-3.5 max-h-60 overflow-y-auto">
                        {selectedApp.resumeText}
                      </pre>
                    </div>

                    <form
                      onSubmit={handleSaveDecision}
                      className="border-t border-slate-200 pt-4 space-y-3"
                    >
                      <h4 className="text-sm font-semibold text-slate-900">
                        Human Shortlist Decision
                      </h4>
                      <p className="text-xs text-slate-500">
                        Review the candidate evidence above before making a shortlist determination. You may override the advisory ranking at any time.
                      </p>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">
                            Status
                          </label>
                          <select
                            value={decisionStatus}
                            onChange={(e) =>
                              setDecisionStatus(
                                e.target.value as ApplicationStatus
                              )
                            }
                            className="w-full rounded-md border border-slate-300 px-2.5 py-2 text-xs text-slate-900 bg-white focus:border-blue-700 focus:outline-none"
                          >
                            <option value="submitted">Submitted</option>
                            <option value="under_review">Under Review</option>
                            <option value="shortlisted">Shortlisted</option>
                            <option value="interview">Schedule Interview</option>
                            <option value="declined">Not Selected</option>
                          </select>
                        </div>

                        <div className="sm:col-span-2">
                          <label className="block text-xs font-medium text-slate-700 mb-1">
                            Reviewer Rationale
                          </label>
                          <input
                            type="text"
                            value={decisionNote}
                            onChange={(e) => setDecisionNote(e.target.value)}
                            placeholder="Document job-related rationale for auditability..."
                            className="w-full rounded-md border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-blue-700 focus:outline-none"
                          />
                        </div>
                      </div>

                      {decisionSavedMsg && (
                        <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                          <Check className="w-4 h-4" />
                          <span>{decisionSavedMsg}</span>
                        </div>
                      )}

                      <div className="flex justify-end">
                        <button
                          type="submit"
                          disabled={savingDecision}
                          className="px-4 py-2 text-xs font-semibold rounded-md bg-blue-800 text-white hover:bg-blue-900 disabled:opacity-50 transition-colors cursor-pointer"
                        >
                          {savingDecision
                            ? 'Saving Decision...'
                            : 'Save Human Decision'}
                        </button>
                      </div>
                    </form>
                  </section>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {tab === 'jobs' && (
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-slate-900">
              Published Campus Openings
            </h3>
            <button
              type="button"
              onClick={() => setShowCreateForm((v) => !v)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-md bg-blue-800 text-white hover:bg-blue-900 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{showCreateForm ? 'Cancel' : 'Post New Job'}</span>
            </button>
          </div>

          {showCreateForm && (
            <form
              onSubmit={handleCreateJob}
              className="rounded-lg border border-slate-200 bg-white p-6 space-y-4"
            >
              <h4 className="text-sm font-semibold text-slate-900 border-b border-slate-100 pb-2">
                Create Job Opening
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Job Title
                  </label>
                  <input
                    type="text"
                    required
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                    placeholder="e.g. Junior Backend Engineer"
                    className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Company
                  </label>
                  <input
                    type="text"
                    required
                    value={jobCompany}
                    onChange={(e) => setJobCompany(e.target.value)}
                    className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Location
                  </label>
                  <input
                    type="text"
                    required
                    value={jobLocation}
                    onChange={(e) => setJobLocation(e.target.value)}
                    placeholder="e.g. Bengaluru (Hybrid)"
                    className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Employment Type
                  </label>
                  <select
                    value={jobType}
                    onChange={(e) => setJobType(e.target.value as JobType)}
                    className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 bg-white focus:border-blue-700 focus:outline-none"
                  >
                    <option value="Full-Time">Full-Time</option>
                    <option value="Internship">Internship</option>
                    <option value="Co-op">Co-op</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Compensation Range (Optional)
                  </label>
                  <input
                    type="text"
                    value={jobSalary}
                    onChange={(e) => setJobSalary(e.target.value)}
                    placeholder="e.g. $70,000 - $85,000"
                    className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Required Skills (comma-separated)
                  </label>
                  <input
                    type="text"
                    required
                    value={jobSkills}
                    onChange={(e) => setJobSkills(e.target.value)}
                    placeholder="Node.js, Express, SQL, Docker"
                    className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Job Description (minimum 20 characters)
                </label>
                <textarea
                  rows={4}
                  required
                  value={jobDesc}
                  onChange={(e) => setJobDesc(e.target.value)}
                  placeholder="Describe responsibilities, tech stack, and project expectations..."
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowCreateForm(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingJob}
                  className="px-5 py-2 text-xs font-semibold rounded-md bg-blue-800 text-white hover:bg-blue-900 disabled:opacity-50 cursor-pointer"
                >
                  {creatingJob ? 'Publishing...' : 'Publish Job Posting'}
                </button>
              </div>
            </form>
          )}

          <div className="rounded-lg border border-slate-200 bg-white overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Role & Company</th>
                  <th className="py-3 px-4">Type & Location</th>
                  <th className="py-3 px-4 text-right">Applicants</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {jobs.map((job) => (
                  <tr key={job.id} className="hover:bg-slate-50/60">
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-slate-900">
                        {job.title}
                      </div>
                      <div className="text-xs text-slate-500">{job.company}</div>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600">
                      {job.type} · {job.location}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-900">
                      {job.applicantCount ?? 0}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-semibold">
                      <span
                        className={
                          job.status === 'open'
                            ? 'text-emerald-700'
                            : 'text-slate-500'
                        }
                      >
                        {job.status === 'open' ? 'Open' : 'Closed'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleToggleJobStatus(job)}
                        className="px-3 py-1.5 text-xs font-medium rounded-md border border-slate-300 text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        {job.status === 'open' ? 'Close Role' : 'Reopen Role'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
