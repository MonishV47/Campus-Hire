import { useEffect, useState } from 'react';
import { Activity, RefreshCw, ShieldCheck } from 'lucide-react';
import { api } from '../lib/api.ts';
import type { BiasCheckResult, ServiceMetrics, User, UserRole } from '../types.ts';

interface BiasAndHealthViewProps {
  user: User | null;
  onSwitchRole: (role: UserRole) => Promise<void>;
}

export function BiasAndHealthView({
  user,
  onSwitchRole,
}: BiasAndHealthViewProps) {
  const [health, setHealth] = useState<{
    status: string;
    service: string;
    timestamp: string;
    uptimeSeconds: number;
    matcherVersion: string;
  } | null>(null);
  const [metrics, setMetrics] = useState<ServiceMetrics | null>(null);
  const [biasReport, setBiasReport] = useState<{
    testedAt: string;
    modelVersion: string;
    results: BiasCheckResult[];
    caveat: string;
  } | null>(null);
  const [loadingHealth, setLoadingHealth] = useState(true);
  const [runningBias, setRunningBias] = useState(false);
  const [biasError, setBiasError] = useState<string | null>(null);

  async function fetchServiceStatus() {
    setLoadingHealth(true);
    try {
      const [h, m] = await Promise.all([api.getHealth(), api.getMetrics()]);
      setHealth(h);
      setMetrics(m);
    } catch {
      // ignore transient errors
    } finally {
      setLoadingHealth(false);
    }
  }

  useEffect(() => {
    fetchServiceStatus();
  }, []);

  async function handleRunBiasAudit() {
    setRunningBias(true);
    setBiasError(null);
    try {
      const res = await api.runBiasCheck();
      setBiasReport(res);
    } catch (err) {
      setBiasError(
        err instanceof Error ? err.message : 'Unable to run counterfactual audit'
      );
    } finally {
      setRunningBias(false);
    }
  }

  const canRunBias = user && (user.role === 'officer' || user.role === 'recruiter');

  return (
    <div className="space-y-8">
      <div className="border-b border-slate-200 pb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">
            Fairness Evaluation & System Health
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Verify counterfactual invariance against protected attributes and monitor live Express API health metrics.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchServiceStatus}
          disabled={loadingHealth}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh Telemetry</span>
        </button>
      </div>

      {/* Live Health & Service Metrics (FR-10) */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-slate-700" />
          <h3 className="text-base font-semibold text-slate-900">
            API Service Health & Monitoring (FR-10)
          </h3>
        </div>

        {loadingHealth || !health || !metrics ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-24 rounded-lg border border-slate-200 bg-white animate-pulse"
              />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-lg border border-slate-200 bg-white p-4">
              <p className="text-xs font-medium text-slate-500">
                API Health Status
              </p>
              <p className="mt-1 font-mono text-lg font-semibold text-emerald-700">
                {health.status.toUpperCase()} · {health.service}
              </p>
              <p className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
                Uptime: {health.uptimeSeconds}s
              </p>
            </div>

            <div className="rounded-lg border border-slate-200 bg-white p-4">
              <p className="text-xs font-medium text-slate-500">
                API Requests Handled
              </p>
              <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-900">
                {metrics.totalRequests}
              </p>
              <p className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
                Errors (5xx): {metrics.errorCount}
              </p>
            </div>

            <div className="rounded-lg border border-slate-200 bg-white p-4">
              <p className="text-xs font-medium text-slate-500">
                Match Evaluations
              </p>
              <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-blue-800">
                {metrics.matchRequests}
              </p>
              <p className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
                Semantic calls: {metrics.semanticMatchRequests}
              </p>
            </div>

            <div className="rounded-lg border border-slate-200 bg-white p-4">
              <p className="text-xs font-medium text-slate-500">
                Mean API Latency
              </p>
              <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-900">
                {metrics.avgResponseTimeMs} ms
              </p>
              <p className="mt-1 text-xs text-slate-500 font-mono">
                {metrics.matcherVersion}
              </p>
            </div>
          </div>
        )}
      </section>

      {/* Controlled Counterfactual Bias & Fairness Evaluation (Section 9.5) */}
      <section className="rounded-lg border border-slate-200 bg-white p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="space-y-1 max-w-2xl">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-blue-800" />
              <h3 className="text-base font-semibold text-slate-900">
                Counterfactual Bias & Fairness Check (Section 9.5)
              </h3>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Evaluates whether matching scores shift when identical technical resumes are paired with different candidate names, college identifiers, or gender-coded phrasing.
            </p>
          </div>

          {canRunBias ? (
            <button
              type="button"
              onClick={handleRunBiasAudit}
              disabled={runningBias}
              className="px-4 py-2 text-xs font-semibold rounded-md bg-blue-800 text-white hover:bg-blue-900 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {runningBias ? 'Running Audit...' : 'Run Counterfactual Audit'}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onSwitchRole('officer')}
              className="px-4 py-2 text-xs font-semibold rounded-md border border-blue-200 bg-blue-50 text-blue-800 hover:bg-blue-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Switch to Placement Officer to Run Audit
            </button>
          )}
        </div>

        {biasError && (
          <div className="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
            {biasError}
          </div>
        )}

        {biasReport ? (
          <div className="space-y-4">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4">Test Pair</th>
                    <th className="py-3 px-4">Attribute Tested</th>
                    <th className="py-3 px-4">Variant A</th>
                    <th className="py-3 px-4">Variant B</th>
                    <th className="py-3 px-4 text-right">Measured Gap</th>
                    <th className="py-3 px-4">Result</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {biasReport.results.map((item) => (
                    <tr key={item.id}>
                      <td className="py-3 px-4 font-medium text-slate-900">
                        {item.pairName}
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        {item.attributeTested}
                      </td>
                      <td className="py-3 px-4 text-slate-700">
                        {item.variantA.label} (
                        <span className="font-mono font-semibold tabular-nums">
                          {item.variantA.score}%
                        </span>
                        )
                      </td>
                      <td className="py-3 px-4 text-slate-700">
                        {item.variantB.label} (
                        <span className="font-mono font-semibold tabular-nums">
                          {item.variantB.score}%
                        </span>
                        )
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums text-slate-900">
                        {item.scoreGap}%
                      </td>
                      <td className="py-3 px-4 font-semibold">
                        <span
                          className={
                            item.passed ? 'text-emerald-700' : 'text-rose-700'
                          }
                        >
                          {item.passed ? 'Invariant (Pass)' : 'Drift Detected'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-md p-3">
              <strong className="font-semibold text-slate-800">
                Evaluation Limitation:
              </strong>{' '}
              {biasReport.caveat}
            </p>
          </div>
        ) : (
          <p className="text-xs text-slate-500">
            Click &ldquo;Run Counterfactual Audit&rdquo; to execute the 3 controlled test pairs through the live matching endpoint and inspect measured score deltas.
          </p>
        )}
      </section>
    </div>
  );
}
