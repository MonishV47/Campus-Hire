import { useEffect, useState } from 'react';
import { api } from '../lib/api.ts';
import type { ApplicationStatus, User } from '../types.ts';

interface OfficerWorkspaceProps {
  user: User;
  onNavigateTab: (view: 'bias') => void;
}

export function OfficerWorkspace({ user, onNavigateTab }: OfficerWorkspaceProps) {
  const [data, setData] = useState<Awaited<
    ReturnType<typeof api.getOfficerOverview>
  > | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .getOfficerOverview()
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : 'Failed to load placement officer overview'
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user.id]);

  const STATUS_TEXT: Record<ApplicationStatus, string> = {
    submitted: 'Submitted',
    under_review: 'Under Review',
    shortlisted: 'Shortlisted',
    interview: 'Interview',
    declined: 'Declined',
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">
            Placement Officer Oversight
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Monitor campus recruitment pipeline activity, human review decisions, and privacy-preserving audit trails.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigateTab('bias')}
          className="px-4 py-2 text-xs font-semibold rounded-md bg-blue-800 text-white hover:bg-blue-900 transition-colors cursor-pointer"
        >
          Open Bias & Health Workbench
        </button>
      </div>

      {error && (
        <div className="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      {loading || !data ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-24 rounded-lg border border-slate-200 bg-white animate-pulse"
            />
          ))}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-lg border border-slate-200 bg-white p-4">
              <p className="text-xs font-medium text-slate-500">Open Roles</p>
              <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-900">
                {data.summary.openJobs}
                <span className="text-xs font-normal text-slate-400 ml-1.5">
                  / {data.summary.totalJobs} total
                </span>
              </p>
            </div>

            <div className="rounded-lg border border-slate-200 bg-white p-4">
              <p className="text-xs font-medium text-slate-500">
                Total Applications
              </p>
              <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-900">
                {data.summary.totalApplications}
              </p>
            </div>

            <div className="rounded-lg border border-slate-200 bg-white p-4">
              <p className="text-xs font-medium text-slate-500">
                Shortlisted & Interview
              </p>
              <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-emerald-700">
                {data.summary.statusCounts.shortlisted +
                  data.summary.statusCounts.interview}
              </p>
            </div>

            <div className="rounded-lg border border-slate-200 bg-white p-4">
              <p className="text-xs font-medium text-slate-500">
                Mean Advisory Score
              </p>
              <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-blue-800">
                {data.summary.avgMatchScore}%
              </p>
            </div>
          </div>

          <section className="rounded-lg border border-slate-200 bg-white overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200">
              <h3 className="text-base font-semibold text-slate-900">
                Recruitment Activity by Opening
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4">Opening</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Applicants</th>
                    <th className="py-3 px-4 text-right">Shortlisted</th>
                    <th className="py-3 px-4 text-right">Avg Match</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {data.jobBreakdown.map((row) => (
                    <tr key={row.id} className="hover:bg-slate-50/60">
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-900">
                          {row.title}
                        </div>
                        <div className="text-xs text-slate-500">
                          {row.company}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs font-semibold">
                        <span
                          className={
                            row.status === 'open'
                              ? 'text-emerald-700'
                              : 'text-slate-500'
                          }
                        >
                          {row.status === 'open' ? 'Open' : 'Closed'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900">
                        {row.applicantCount}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-emerald-700">
                        {row.shortlistedCount}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900">
                        {row.avgScore}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="rounded-lg border border-slate-200 bg-white overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-base font-semibold text-slate-900">
                PII-Minimized Human Decision Log
              </h3>
              <span className="text-xs text-slate-500">
                Personal names and emails masked for oversight auditing
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4">Candidate Ref</th>
                    <th className="py-3 px-4">Job</th>
                    <th className="py-3 px-4 text-right">Match</th>
                    <th className="py-3 px-4">Human Decision</th>
                    <th className="py-3 px-4">Reviewer Rationale</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {data.recentReviews.map((rev) => (
                    <tr key={rev.id} className="hover:bg-slate-50/60">
                      <td className="py-3 px-4 font-mono text-xs text-slate-800">
                        {rev.candidateCode}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-900 text-xs">
                          {rev.jobTitle}
                        </div>
                        <div className="text-xs text-slate-500">
                          {rev.company}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-slate-800">
                        {rev.matchScore}%
                      </td>
                      <td className="py-3 px-4 text-xs font-semibold text-slate-800">
                        {STATUS_TEXT[rev.status]}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600">
                        {rev.decisionNote || 'Recorded without note'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
