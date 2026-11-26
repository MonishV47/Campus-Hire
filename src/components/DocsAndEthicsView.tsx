export function DocsAndEthicsView() {
  const functionalReqs = [
    ['FR-01', 'Students can create or manage a profile and resume.'],
    ['FR-02', 'Students can browse job openings and view job details.'],
    ['FR-03', 'Students can submit applications with resume content.'],
    ['FR-04', 'Recruiters can create, edit, and close job postings.'],
    ['FR-05', 'Recruiters can view applicants for each job.'],
    ['FR-06', 'The matching service compares resume text and job description text.'],
    ['FR-07', 'Matching output contains score, matched terms, and explanation.'],
    ['FR-08', 'Recruiters can sort and filter candidate results.'],
    ['FR-09', 'Placement officers can monitor recruitment workflow.'],
    ['FR-10', 'The system logs relevant errors and provides health status.'],
  ];

  const testCases = [
    ['TC-01', 'Submit valid job posting', 'Job saved and visible'],
    ['TC-02', 'Submit posting with missing title', 'Validation error (400)'],
    ['TC-03', 'Submit valid application', 'Application recorded (201)'],
    ['TC-04', 'Match resume with job text', 'Score and explanation returned'],
    ['TC-05', 'Send empty resume text', '400 / Zod validation error'],
    ['TC-06', 'Use oversized input (>1MB)', 'Rejected safely (413)'],
    ['TC-07', 'Student attempts recruiter-only endpoint', 'Access denied (403)'],
    ['TC-08', 'Recruiter views candidate list', 'Authorized list returned'],
    ['TC-09', 'Open portal in browser', 'Core UI loads cleanly'],
    ['TC-10', 'Match result display', 'Score, terms, and advisory notice shown'],
    ['TC-11', 'CI test workflow', 'GitHub Actions reports pass/fail'],
    ['TC-12', 'Container start', 'Dockerfile health check passes'],
  ];

  return (
    <div className="space-y-8 max-w-5xl">
      <div className="border-b border-slate-200 pb-4">
        <h2 className="text-xl font-semibold text-slate-900">
          Architecture, Requirements & Responsible AI Policy
        </h2>
        <p className="text-sm text-slate-600 mt-0.5">
          Reference specification from the CampusHire Integrated Project Report, including SRS requirements, test matrix, and ethical safeguards.
        </p>
      </div>

      <section className="rounded-lg border border-slate-200 bg-white p-6 space-y-3">
        <h3 className="text-base font-semibold text-slate-900">
          Ethical Statement & Human Oversight (Section 11.2)
        </h3>
        <p className="text-sm text-slate-700 leading-relaxed">
          CampusHire is a recruitment support prototype designed to reduce repetitive manual screening while preserving human accountability. Matching scores are strictly advisory—they highlight overlapping terminology and optional semantic evidence, and must never be treated as a hiring probability or used for automated rejection. Every shortlist, interview, and selection decision remains with a human recruiter.
        </p>
        <ul className="text-xs text-slate-600 space-y-1.5 list-disc pl-5 pt-2">
          <li>Demographic attributes, candidate names, college names, gender, and age are excluded from baseline scoring features.</li>
          <li>All API routes enforce Zod input validation, payload limits, rate limiting, and role-based access control.</li>
          <li>Placement officer dashboards mask personal applicant identifiers and emails in audit logs.</li>
        </ul>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-lg border border-slate-200 bg-white overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h3 className="text-base font-semibold text-slate-900">
              System Requirements (FR-01 to FR-10)
            </h3>
          </div>
          <table className="w-full text-left border-collapse text-xs">
            <tbody className="divide-y divide-slate-100">
              {functionalReqs.map(([id, desc]) => (
                <tr key={id}>
                  <td className="py-2.5 px-4 font-mono font-semibold text-blue-800 whitespace-nowrap">
                    {id}
                  </td>
                  <td className="py-2.5 px-4 text-slate-700">{desc}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="rounded-lg border border-slate-200 bg-white overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h3 className="text-base font-semibold text-slate-900">
              Verification Test Case Matrix (TC-01 to TC-12)
            </h3>
          </div>
          <table className="w-full text-left border-collapse text-xs">
            <tbody className="divide-y divide-slate-100">
              {testCases.map(([id, test, outcome]) => (
                <tr key={id}>
                  <td className="py-2.5 px-4 font-mono font-semibold text-slate-800 whitespace-nowrap">
                    {id}
                  </td>
                  <td className="py-2.5 px-4 text-slate-700">{test}</td>
                  <td className="py-2.5 px-4 text-emerald-700 font-medium">
                    {outcome}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
    </div>
  );
}
