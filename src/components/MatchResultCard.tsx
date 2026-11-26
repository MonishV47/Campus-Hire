import { AlertCircle, CheckCircle2, Cpu, Info } from 'lucide-react';
import type { MatchResult } from '../types.ts';

interface MatchResultCardProps {
  result: MatchResult;
  onRunSemantic?: () => void;
  semanticLoading?: boolean;
  semanticError?: string | null;
}

export function MatchResultCard({
  result,
  onRunSemantic,
  semanticLoading = false,
  semanticError = null,
}: MatchResultCardProps) {
  const scoreTone =
    result.score >= 70
      ? 'text-emerald-700'
      : result.score >= 40
        ? 'text-amber-700'
        : 'text-rose-700';

  const scoreLabel =
    result.score >= 70
      ? 'Strong overlap'
      : result.score >= 40
        ? 'Moderate overlap'
        : 'Low overlap';

  return (
    <section
      aria-label="Match analysis"
      className="rounded-lg border border-slate-200 bg-white p-5 space-y-5"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            Explainable Match Analysis
          </h3>
          <p className="mt-0.5 text-xs text-slate-500 font-mono">
            Engine: {result.modelVersion}
          </p>
        </div>

        <div className="flex items-baseline gap-2.5">
          <span className={`font-mono text-3xl font-semibold tabular-nums ${scoreTone}`}>
            {result.score}%
          </span>
          <span className={`text-xs font-medium ${scoreTone}`}>
            {scoreLabel}
          </span>
        </div>
      </div>

      <p className="text-sm leading-relaxed text-slate-700">
        {result.explanation}
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div>
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-2">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
            <span>Matched Terms ({result.matchedTerms.length})</span>
          </div>
          {result.matchedTerms.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {result.matchedTerms.map((term) => (
                <code
                  key={term}
                  className="font-mono text-xs px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200"
                >
                  {term}
                </code>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500">No direct keyword matches found.</p>
          )}
        </div>

        <div>
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-2">
            <AlertCircle className="w-3.5 h-3.5 text-amber-700 shrink-0" />
            <span>Missing or Unmatched Terms ({result.missingTerms.length})</span>
          </div>
          {result.missingTerms.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {result.missingTerms.map((term) => (
                <code
                  key={term}
                  className="font-mono text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200"
                >
                  {term}
                </code>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500">All indexed job terms matched.</p>
          )}
        </div>
      </div>

      {result.semanticAnalysis ? (
        <div className="border-t border-slate-200 pt-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
              <Cpu className="w-4 h-4 text-blue-700 shrink-0" />
              <span>AI Semantic Evaluation ({result.semanticAnalysis.model})</span>
            </div>
            <span className="font-mono text-sm font-semibold tabular-nums text-blue-800">
              Semantic alignment: {result.semanticAnalysis.semanticScore}%
            </span>
          </div>
          <p className="text-sm text-slate-700 leading-relaxed">
            {result.semanticAnalysis.summary}
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div>
              <p className="font-semibold text-slate-800 mb-1.5">
                Evidence-Backed Strengths
              </p>
              <ul className="space-y-1 text-slate-700 list-disc pl-4">
                {result.semanticAnalysis.strengths.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
            <div>
              <p className="font-semibold text-slate-800 mb-1.5">
                Gaps to Verify in Review
              </p>
              <ul className="space-y-1 text-slate-700 list-disc pl-4">
                {result.semanticAnalysis.gaps.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      ) : onRunSemantic ? (
        <div className="border-t border-slate-100 pt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-slate-600">
            Need semantic context for equivalent phrasing? Run optional AI evaluation.
          </p>
          <button
            type="button"
            onClick={onRunSemantic}
            disabled={semanticLoading}
            className="px-3.5 py-2 text-xs font-medium rounded-md border border-blue-200 bg-blue-50 text-blue-800 hover:bg-blue-100 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {semanticLoading ? 'Running AI Evaluation...' : 'Run AI Semantic Check'}
          </button>
        </div>
      ) : null}

      {semanticError ? (
        <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-md px-3 py-2">
          {semanticError}
        </p>
      ) : null}

      <div className="flex items-start gap-2 rounded-md bg-slate-50 border border-slate-200 px-3 py-2.5 text-xs text-slate-600">
        <Info className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
        <p>
          <strong className="font-semibold text-slate-800">Advisory Notice:</strong>{' '}
          {result.advisoryNotice} Scores do not represent a probability of hiring success.
        </p>
      </div>
    </section>
  );
}
