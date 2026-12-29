import { useState } from 'react';
import { SECURITY_ITEMS, TRADE_OFFS } from '../data/architectureData';

const DATASET_SIZE = 75_000;
const BATCH_OPTIONS = [1, 50, 100, 500, 1000, 2500, 5000];

export function TimingSecurityView() {
  const [selectedBatch, setSelectedBatch] = useState(1000);

  const flushCount = Math.ceil(DATASET_SIZE / selectedBatch);
  const defaultFlushCount = Math.ceil(DATASET_SIZE / 1000);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Timing, Security &amp; Trade-Offs
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Deterministic batch round-trip calculations, security verification matrix, and architectural trade-offs.
        </p>
      </div>

      {/* Deterministic batch math calculator */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              JDBC Batch Flush Calculator (75,000 Rows)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Exact mathematical count of flush/clear cycles and sequence calls — not fabricated runtime benchmarks.
            </p>
          </div>
          <div className="flex flex-wrap gap-1 p-1 bg-slate-100 rounded-md">
            {BATCH_OPTIONS.map((size) => (
              <button
                key={size}
                type="button"
                onClick={() => setSelectedBatch(size)}
                className={`px-2.5 py-1 text-xs font-mono tabular-nums rounded transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-blue-700 ${
                  selectedBatch === size
                    ? 'bg-white text-slate-900 font-semibold shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {size.toLocaleString()}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
          <div className="bg-slate-50 rounded-md p-4">
            <p className="text-xs text-slate-500">Flush / Clear Cycles</p>
            <p className="mt-1 text-2xl font-semibold font-mono tabular-nums text-slate-900">
              {flushCount.toLocaleString()}
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              Default (batch_size=1,000): {defaultFlushCount} cycles
            </p>
          </div>
          <div className="bg-slate-50 rounded-md p-4">
            <p className="text-xs text-slate-500">Sequence Calls (alloc={selectedBatch.toLocaleString()})</p>
            <p className="mt-1 text-2xl font-semibold font-mono tabular-nums text-slate-900">
              {flushCount.toLocaleString()}
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              vs. 75,000 calls with GenerationType.IDENTITY
            </p>
          </div>
          <div className="bg-slate-50 rounded-md p-4">
            <p className="text-xs text-slate-500">Peak Persistence Context</p>
            <p className="mt-1 text-2xl font-semibold font-mono tabular-nums text-slate-900">
              {selectedBatch.toLocaleString()} rows
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              Cleared every batch to cap JVM heap usage
            </p>
          </div>
        </div>

        <div className="overflow-x-auto pt-2">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 font-medium">
                <th className="py-2 pr-4">Operation</th>
                <th className="py-2 px-4">Budget (config/application.properties)</th>
                <th className="py-2 px-4">Measurement API</th>
                <th className="py-2 pl-4">Local Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr>
                <td className="py-3 pr-4 text-slate-900 font-medium">Batched Seed (75,000 rows)</td>
                <td className="py-3 px-4 font-mono tabular-nums text-slate-700">&lt;= 15,000 ms</td>
                <td className="py-3 px-4 font-mono text-slate-600">System.nanoTime() → seedMs</td>
                <td className="py-3 pl-4 text-slate-500">Run ./run.sh --test-only to measure</td>
              </tr>
              <tr>
                <td className="py-3 pr-4 text-slate-900 font-medium">CategoryAggregate JPQL</td>
                <td className="py-3 px-4 font-mono tabular-nums text-slate-700">&lt;= 1,500 ms</td>
                <td className="py-3 px-4 font-mono text-slate-600">System.nanoTime() → queryMs</td>
                <td className="py-3 pl-4 text-slate-500">Run ./run.sh --test-only to measure</td>
              </tr>
              <tr>
                <td className="py-3 pr-4 text-slate-900 font-medium">OverallTotals Summary JPQL</td>
                <td className="py-3 px-4 font-mono tabular-nums text-slate-700">&lt;= 1,500 ms</td>
                <td className="py-3 px-4 font-mono text-slate-600">System.nanoTime() → queryMs</td>
                <td className="py-3 pl-4 text-slate-500">Run ./run.sh --test-only to measure</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Security Check Matrix */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">Security Check</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Parameterized JPQL, input bounds, LIKE escaping, and externalized secrets
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-500 font-medium">
                <th className="py-2.5 px-6 whitespace-nowrap">Control</th>
                <th className="py-2.5 px-4">Implementation Mechanism</th>
                <th className="py-2.5 px-4">Verified By</th>
                <th className="py-2.5 px-6 whitespace-nowrap">State</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {SECURITY_ITEMS.map((item) => (
                <tr key={item.control} className="hover:bg-slate-50/70">
                  <td className="py-3 px-6 font-medium text-slate-900 whitespace-nowrap">{item.control}</td>
                  <td className="py-3 px-4 text-slate-600">{item.mechanism}</td>
                  <td className="py-3 px-4 font-mono text-[11px] text-slate-500">{item.verifiedBy}</td>
                  <td className="py-3 px-6 text-green-700 font-medium whitespace-nowrap">{item.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Trade-Offs Report */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">Trade-Offs Report</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Key design decisions, benefits, constraints, and production mitigations
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-500 font-medium">
                <th className="py-2.5 px-6">Decision</th>
                <th className="py-2.5 px-4">Benefit</th>
                <th className="py-2.5 px-4">Trade-Off</th>
                <th className="py-2.5 px-6">Mitigation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {TRADE_OFFS.map((item) => (
                <tr key={item.decision} className="hover:bg-slate-50/70 align-top">
                  <td className="py-3.5 px-6 font-medium text-slate-900">{item.decision}</td>
                  <td className="py-3.5 px-4 text-slate-600">{item.benefit}</td>
                  <td className="py-3.5 px-4 text-slate-600">{item.tradeOff}</td>
                  <td className="py-3.5 px-6 text-slate-600">{item.mitigation}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
