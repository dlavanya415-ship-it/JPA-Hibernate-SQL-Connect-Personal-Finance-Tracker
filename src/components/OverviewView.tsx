import { ArrowRight, Copy, Check } from 'lucide-react';
import { useState } from 'react';
import { CONFIG_SPECS } from '../data/architectureData';
import { PROJECT_STATS } from '../data/projectFiles';

interface OverviewViewProps {
  onNavigate: (tab: 'files' | 'hygiene' | 'schema' | 'timing') => void;
  onOpenFile: (path: string) => void;
}

const KEY_METRICS = [
  {
    label: 'Seed Dataset Size',
    value: '75,000',
    detail: '12 categories · deterministic seed',
  },
  {
    label: 'Hibernate Batch Size',
    value: '1,000',
    detail: '75 JDBC batch flushes · sequence pre-alloc',
  },
  {
    label: 'Seed Timing Budget',
    value: '15,000 ms',
    detail: 'Measured via System.nanoTime()',
  },
  {
    label: 'Query Timing Budget',
    value: '1,500 ms',
    detail: 'CategoryAggregate JPQL projection',
  },
];

const QUICK_FILES = [
  {
    path: 'pom.xml',
    title: 'Maven Build Descriptor',
    detail: 'Java 21 · Spring Boot 3.4.2 · Data JPA · Validation · H2 · Test',
  },
  {
    path: 'config/application.properties',
    title: 'Externalized Properties',
    detail: 'Batching, hygiene limits, budgets, zero hardcoded credentials',
  },
  {
    path: 'src/main/java/com/finance/tracker/service/LedgerJpaService.java',
    title: 'LedgerJpaService',
    detail: 'Batched flush/clear seeding and timed parameterized JPQL calls',
  },
  {
    path: 'src/test/java/com/finance/tracker/LedgerJpaServiceTest.java',
    title: 'LedgerJpaServiceTest',
    detail: '@DataJpaTest 75k budget assertions, SQLi checks, index test',
  },
];

export function OverviewView({ onNavigate, onOpenFile }: OverviewViewProps) {
  const [copiedCmd, setCopiedCmd] = useState(false);

  const handleCopyCommand = async () => {
    try {
      await navigator.clipboard.writeText('./run.sh');
      setCopiedCmd(true);
      setTimeout(() => setCopiedCmd(false), 1800);
    } catch {
      setCopiedCmd(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Intro block */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-slate-200">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-medium text-slate-500">
            Java 21 · Spring Boot 3.4.2 · Spring Data JPA · Hibernate 6 · H2 (PostgreSQL mode)
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
            Personal Finance Tracker JPA Project
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Complete Level 27 SQL Connect backend packaged with {PROJECT_STATS.fileCount} source, configuration,
            test, and CI files ({PROJECT_STATS.totalLines.toLocaleString()} lines). Inspect every file directly
            from disk, test input hygiene rules live, review indexed JPQL queries, or download the archive to run locally.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0 bg-white border border-slate-200 rounded-lg px-3 py-2">
          <code className="text-xs font-mono text-slate-800 whitespace-nowrap">./run.sh</code>
          <button
            type="button"
            onClick={handleCopyCommand}
            aria-label="Copy run command"
            className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded transition-colors focus-visible:outline-2 focus-visible:outline-blue-700"
          >
            {copiedCmd ? <Check className="w-3.5 h-3.5 text-green-700" /> : <Copy className="w-3.5 h-3.5" />}
          </button>
        </div>
      </section>

      {/* Primary KPI row */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {KEY_METRICS.map((item) => (
          <div key={item.label} className="bg-white border border-slate-200 rounded-lg p-5">
            <p className="text-xs font-medium text-slate-500">{item.label}</p>
            <p className="mt-2 text-2xl font-semibold font-mono tabular-nums tracking-tight text-slate-900">
              {item.value}
            </p>
            <p className="mt-1.5 text-xs text-slate-500">{item.detail}</p>
          </div>
        ))}
      </section>

      {/* Execution environment notice */}
      <section className="bg-slate-50 border border-slate-200 rounded-lg px-5 py-4 text-sm text-slate-700">
        <span className="font-semibold text-slate-900">Timing verification note: </span>
        Java and Maven are not pre-installed in this browser workspace container, so no synthetic
        benchmark figures are shown. Download the project ZIP or clone the repository and execute{' '}
        <code className="text-xs font-mono bg-white border border-slate-200 px-1.5 py-0.5 rounded">
          ./run.sh --test-only
        </code>{' '}
        to measure actual <code className="text-xs font-mono">seedMs</code> and{' '}
        <code className="text-xs font-mono">queryMs</code> on your JVM (also automated in{' '}
        <code className="text-xs font-mono">.github/workflows/ci.yml</code>).
      </section>

      {/* Two-column quick files & navigation */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Core Project Files</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {PROJECT_STATS.javaFileCount} Java classes · {(PROJECT_STATS.totalBytes / 1024).toFixed(1)} KB total
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('files')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-700 rounded"
            >
              Open Explorer
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {QUICK_FILES.map((file) => (
              <button
                key={file.path}
                type="button"
                onClick={() => onOpenFile(file.path)}
                className="w-full text-left px-6 py-3.5 hover:bg-slate-50 transition-colors flex items-center justify-between gap-4 focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-blue-700"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-900">{file.title}</p>
                  <p className="text-xs text-slate-500 truncate mt-0.5">{file.detail}</p>
                </div>
                <span className="text-xs font-mono text-slate-400 hidden sm:inline whitespace-nowrap shrink-0">
                  {file.path.split('/').pop()}
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-6 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <h2 className="text-base font-semibold text-slate-900">Engineering Views</h2>
            <div className="space-y-3 text-sm">
              <button
                type="button"
                onClick={() => onNavigate('schema')}
                className="w-full text-left pb-3 border-b border-slate-100 hover:text-blue-700 transition-colors group"
              >
                <div className="flex items-center justify-between font-medium text-slate-900 group-hover:text-blue-700">
                  <span>Schema &amp; JPQL Queries</span>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-700" />
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  ER diagram, 8 indexes, and DTO projection queries.
                </p>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('hygiene')}
                className="w-full text-left pb-3 border-b border-slate-100 hover:text-blue-700 transition-colors group"
              >
                <div className="flex items-center justify-between font-medium text-slate-900 group-hover:text-blue-700">
                  <span>Hygiene Sandbox</span>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-700" />
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Test control-char stripping, LIKE escaping, and BigDecimal bounds.
                </p>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('timing')}
                className="w-full text-left hover:text-blue-700 transition-colors group"
              >
                <div className="flex items-center justify-between font-medium text-slate-900 group-hover:text-blue-700">
                  <span>Timing, Security &amp; Trade-Offs</span>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-700" />
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Batch flush model, SQLi controls, and architecture trade-offs.
                </p>
              </button>
            </div>
          </div>

          <p className="text-xs text-slate-500 pt-2 border-t border-slate-100">
            CI runs on every push via GitHub Actions with Maven dependency caching.
          </p>
        </div>
      </section>

      {/* Externalized properties table */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">Externalized Configuration</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Bound from config/application.properties via AppProperties
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                <th className="py-2.5 px-6 whitespace-nowrap">Property Key</th>
                <th className="py-2.5 px-4 whitespace-nowrap">Default</th>
                <th className="py-2.5 px-4 whitespace-nowrap">Env Override</th>
                <th className="py-2.5 px-6">Purpose</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {CONFIG_SPECS.map((spec) => (
                <tr key={spec.key} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3 px-6 font-mono text-slate-900 whitespace-nowrap">{spec.key}</td>
                  <td className="py-3 px-4 font-mono tabular-nums text-slate-700 whitespace-nowrap">
                    {spec.defaultValue}
                  </td>
                  <td className="py-3 px-4 font-mono text-slate-500 whitespace-nowrap">{spec.envVar}</td>
                  <td className="py-3 px-6 text-slate-600">{spec.purpose}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
