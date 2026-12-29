import { useMemo, useState } from 'react';
import {
  sanitizeTextWithTrace,
  validateNonNegativeAmount,
  visualizeControlChars,
} from '../lib/inputHygiene';

const PRESETS = [
  {
    label: 'SQLi OR 1=1',
    query: "' OR 1=1 --",
    amount: '125.50',
  },
  {
    label: 'DROP TABLE Payload',
    query: "'; DROP TABLE ledger_entries; --",
    amount: '0',
  },
  {
    label: 'Control Chars',
    query: '  \u0000Salary\t\r\n  Bonus\u0007\u007F  Deposit  ',
    amount: '3400.995',
  },
  {
    label: 'LIKE Wildcards',
    query: 'DevOps_100%\\ops',
    amount: '49.00',
  },
  {
    label: 'Oversized Query',
    query: 'merchant_segment_'.repeat(6),
    amount: '999999999999.99',
  },
  {
    label: 'Negative Amount',
    query: 'Groceries',
    amount: '-0.01',
  },
];

export function HygieneSandboxView() {
  const [rawQuery, setRawQuery] = useState("  \u0000DevOps_100%\t' OR 1=1 --\r\n");
  const [maxLength, setMaxLength] = useState(64);
  const [rawAmount, setRawAmount] = useState('82.456');
  const [fromDate, setFromDate] = useState('2026-01-01');
  const [toDate, setToDate] = useState('2026-12-31');

  const trace = useMemo(() => sanitizeTextWithTrace(rawQuery, maxLength), [rawQuery, maxLength]);
  const amountCheck = useMemo(() => validateNonNegativeAmount(rawAmount), [rawAmount]);
  const dateRangeValid = !fromDate || !toDate || fromDate <= toDate;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Hygiene Sandbox</h1>
        <p className="text-sm text-slate-600 mt-1">
          Interactive mirror of <code className="text-xs font-mono">InputHygiene.java</code>. Test how
          untrusted search text, amounts, and date bounds are sanitized before JPQL parameter binding.
        </p>
      </div>

      {/* Presets */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-slate-500 mr-1">Test payloads:</span>
        {PRESETS.map((preset) => (
          <button
            key={preset.label}
            type="button"
            onClick={() => {
              setRawQuery(preset.query);
              setRawAmount(preset.amount);
            }}
            className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 hover:text-slate-900 transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-blue-700"
          >
            {preset.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Inputs */}
        <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-5">
          <h2 className="text-base font-semibold text-slate-900">Input Boundary</h2>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="raw-query" className="text-xs font-medium text-slate-700">
                Raw Search Query / Text
              </label>
              <span className="text-xs font-mono tabular-nums text-slate-500">
                {rawQuery.length} chars
              </span>
            </div>
            <textarea
              id="raw-query"
              rows={3}
              value={rawQuery}
              onChange={(e) => setRawQuery(e.target.value)}
              className="w-full px-3 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-md text-slate-900 focus:outline-none focus:bg-white focus:border-blue-600 transition-colors"
            />
            <p className="text-[11px] text-slate-500">
              Visualized control characters:{' '}
              <code className="font-mono text-slate-700">
                {visualizeControlChars(rawQuery) || '(empty)'}
              </code>
            </p>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="max-len" className="text-xs font-medium text-slate-700">
                Clamp Limit (app.max-query-length)
              </label>
              <span className="text-xs font-mono tabular-nums text-slate-700">{maxLength}</span>
            </div>
            <input
              id="max-len"
              type="range"
              min={8}
              max={140}
              value={maxLength}
              onChange={(e) => setMaxLength(Number(e.target.value))}
              className="w-full accent-blue-700"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-100">
            <div className="space-y-1.5">
              <label htmlFor="raw-amount" className="text-xs font-medium text-slate-700">
                BigDecimal Amount
              </label>
              <input
                id="raw-amount"
                type="text"
                value={rawAmount}
                onChange={(e) => setRawAmount(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-md text-slate-900 focus:outline-none focus:bg-white focus:border-blue-600 transition-colors"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="from-date" className="text-xs font-medium text-slate-700">
                From Date
              </label>
              <input
                id="from-date"
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-md text-slate-900 focus:outline-none focus:bg-white focus:border-blue-600 transition-colors"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="to-date" className="text-xs font-medium text-slate-700">
                To Date
              </label>
              <input
                id="to-date"
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-md text-slate-900 focus:outline-none focus:bg-white focus:border-blue-600 transition-colors"
              />
            </div>
          </div>
        </section>

        {/* Outputs */}
        <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-5">
          <h2 className="text-base font-semibold text-slate-900">Sanitized Output &amp; Bindings</h2>

          <div className="space-y-3 divide-y divide-slate-100 text-xs">
            <div className="pb-3">
              <p className="font-medium text-slate-500">1. sanitizeText(raw, {maxLength})</p>
              <p className="mt-1.5 font-mono text-slate-900 bg-slate-50 px-3 py-2 rounded-md break-all">
                {trace.sanitized || '(empty string)'}
              </p>
              <p className="mt-1.5 text-[11px] text-slate-500 tabular-nums">
                Control chars stripped: {trace.controlCharsRemoved} · Truncated:{' '}
                {trace.wasTruncated ? 'Yes' : 'No'} · Output length: {trace.sanitized.length}
              </p>
            </div>

            <div className="py-3">
              <p className="font-medium text-slate-500">
                2. sanitizeLikeTerm(raw, {maxLength}) — bound to :term with ESCAPE &apos;\&apos;
              </p>
              <p className="mt-1.5 font-mono text-slate-900 bg-slate-50 px-3 py-2 rounded-md break-all">
                {trace.likeEscaped || '(routes to non-LIKE JPQL method)'}
              </p>
              <p className="mt-1.5 text-[11px] text-slate-500 tabular-nums">
                Wildcards escaped (\, %, _): {trace.escapedCount}
              </p>
            </div>

            <div className="py-3 flex items-start justify-between gap-4">
              <div>
                <p className="font-medium text-slate-500">3. requireNonNegativeAmount</p>
                {amountCheck.valid ? (
                  <p className="mt-1 font-mono tabular-nums text-green-700 font-medium">
                    Accepted · DECIMAL(14,2) = {amountCheck.normalized}
                  </p>
                ) : (
                  <p className="mt-1 font-mono text-red-700 font-medium">
                    Rejected · IllegalArgumentException: {amountCheck.error}
                  </p>
                )}
              </div>
            </div>

            <div className="pt-3">
              <p className="font-medium text-slate-500">4. validateDateRange</p>
              {dateRangeValid ? (
                <p className="mt-1 font-mono tabular-nums text-green-700 font-medium">
                  Accepted · BETWEEN {fromDate || '1970-01-01'} AND {toDate || '9999-12-31'}
                </p>
              ) : (
                <p className="mt-1 font-mono text-red-700 font-medium">
                  Rejected · fromDate must not be after toDate
                </p>
              )}
            </div>
          </div>

          <div className="bg-slate-950 text-slate-100 rounded-md p-4 text-xs font-mono leading-relaxed overflow-x-auto">
            <div className="text-slate-400">PreparedStatement binding preview</div>
            <div className="mt-1">
              WHERE e.entry_date BETWEEN <span className="text-blue-300">?1</span> AND{' '}
              <span className="text-blue-300">?2</span>
            </div>
            {trace.likeEscaped ? (
              <div>
                AND LOWER(e.merchant) LIKE LOWER(CONCAT(&apos;%&apos;,{' '}
                <span className="text-blue-300">?3</span>, &apos;%&apos;)) ESCAPE &apos;\&apos;
              </div>
            ) : (
              <div className="text-slate-400">
                (No LIKE predicate emitted — executes aggregateByDateRange)
              </div>
            )}
            <div className="mt-2 pt-2 border-t border-slate-800 text-slate-300">
              ?1 = &quot;{fromDate || '1970-01-01'}&quot; · ?2 = &quot;{toDate || '9999-12-31'}&quot;
              {trace.likeEscaped ? ` · ?3 = "${trace.likeEscaped}"` : ''}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
