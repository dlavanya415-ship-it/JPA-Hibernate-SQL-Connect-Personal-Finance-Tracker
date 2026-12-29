import { useState } from 'react';
import { INDEX_SPECS, JPQL_QUERIES } from '../data/architectureData';

export function SchemaJpqlView() {
  const [activeQueryId, setActiveQueryId] = useState(JPQL_QUERIES[0].id);
  const activeQuery = JPQL_QUERIES.find((q) => q.id === activeQueryId) ?? JPQL_QUERIES[0];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Schema &amp; JPQL Queries
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Normalized Hibernate schema using pre-allocated sequences and composite indexes aligned to{' '}
          <code className="text-xs font-mono">WHERE</code> and{' '}
          <code className="text-xs font-mono">GROUP BY</code> clauses.
        </p>
      </div>

      {/* Inline SVG Entity-Relationship Diagram */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 overflow-x-auto">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Normalized Entity Diagram</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              One-to-many foreign key relationship · Sequence allocation aligned with batch_size=1,000
            </p>
          </div>
          <span className="text-xs font-mono text-slate-500">H2 PostgreSQL Mode / SQL</span>
        </div>

        <svg
          viewBox="0 0 880 290"
          className="w-full min-w-[680px] h-auto"
          role="img"
          aria-label="Entity relationship diagram showing categories one-to-many ledger_entries"
        >
          {/* Relationship line */}
          <line x1="340" y1="110" x2="500" y2="110" stroke="#1D4ED8" strokeWidth="2" />
          {/* 1 side marker */}
          <line x1="358" y1="98" x2="358" y2="122" stroke="#1D4ED8" strokeWidth="2" />
          {/* N crows-foot marker */}
          <line x1="482" y1="110" x2="500" y2="96" stroke="#1D4ED8" strokeWidth="2" />
          <line x1="482" y1="110" x2="500" y2="124" stroke="#1D4ED8" strokeWidth="2" />
          <text
            x="420"
            y="96"
            textAnchor="middle"
            fill="#1E3A8A"
            fontSize="11"
            fontFamily="JetBrains Mono, monospace"
            fontWeight="500"
          >
            1 : N
          </text>
          <text
            x="420"
            y="130"
            textAnchor="middle"
            fill="#64748B"
            fontSize="10"
            fontFamily="JetBrains Mono, monospace"
          >
            fk_ledger_entries_category
          </text>

          {/* categories table */}
          <rect x="20" y="20" width="320" height="206" rx="8" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
          <path d="M20 28 a8 8 0 0 1 8 -8 h304 a8 8 0 0 1 8 8 v32 h-320 z" fill="#0F172A" />
          <text x="38" y="45" fill="#FFFFFF" fontSize="13" fontWeight="600" fontFamily="JetBrains Mono, monospace">
            categories
          </text>
          <text x="322" y="45" textAnchor="end" fill="#94A3B8" fontSize="10" fontFamily="JetBrains Mono, monospace">
            seq alloc=50
          </text>

          {[
            ['PK id', 'BIGINT NOT NULL'],
            ['UQ name', 'VARCHAR(64) NOT NULL'],
            ['UQ entry_type', 'VARCHAR(16) NOT NULL'],
            ['   description', 'VARCHAR(160)'],
            ['   created_at', 'TIMESTAMP NOT NULL'],
          ].map(([col, type], i) => (
            <g key={col}>
              <text
                x="38"
                y={84 + i * 26}
                fill={col.startsWith('PK') ? '#1D4ED8' : '#0F172A'}
                fontSize="11.5"
                fontFamily="JetBrains Mono, monospace"
                fontWeight={col.startsWith('PK') ? '600' : '400'}
              >
                {col}
              </text>
              <text
                x="322"
                y={84 + i * 26}
                textAnchor="end"
                fill="#64748B"
                fontSize="10.5"
                fontFamily="JetBrains Mono, monospace"
              >
                {type}
              </text>
            </g>
          ))}
          <text x="38" y="214" fill="#475569" fontSize="10" fontFamily="JetBrains Mono, monospace">
            uk(name, entry_type) · idx(name) · idx(entry_type)
          </text>

          {/* ledger_entries table */}
          <rect x="500" y="16" width="360" height="258" rx="8" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
          <path d="M500 24 a8 8 0 0 1 8 -8 h344 a8 8 0 0 1 8 8 v32 h-360 z" fill="#0F172A" />
          <text x="518" y="41" fill="#FFFFFF" fontSize="13" fontWeight="600" fontFamily="JetBrains Mono, monospace">
            ledger_entries
          </text>
          <text x="842" y="41" textAnchor="end" fill="#93C5FD" fontSize="10" fontFamily="JetBrains Mono, monospace">
            seq alloc=1000
          </text>

          {[
            ['PK id', 'BIGINT NOT NULL'],
            ['FK category_id', 'BIGINT NOT NULL'],
            ['   entry_type', 'VARCHAR(16) NOT NULL'],
            ['   amount', 'DECIMAL(14,2) >= 0'],
            ['   entry_date', 'DATE NOT NULL'],
            ['   merchant', 'VARCHAR(80) NOT NULL'],
            ['   description', 'VARCHAR(160) NOT NULL'],
            ['   reference_code', 'VARCHAR(40) NOT NULL'],
          ].map(([col, type], i) => (
            <g key={col}>
              <text
                x="518"
                y={78 + i * 22}
                fill={col.startsWith('PK') || col.startsWith('FK') ? '#1D4ED8' : '#0F172A'}
                fontSize="11.5"
                fontFamily="JetBrains Mono, monospace"
                fontWeight={col.startsWith('PK') || col.startsWith('FK') ? '600' : '400'}
              >
                {col}
              </text>
              <text
                x="842"
                y={78 + i * 22}
                textAnchor="end"
                fill="#64748B"
                fontSize="10.5"
                fontFamily="JetBrains Mono, monospace"
              >
                {type}
              </text>
            </g>
          ))}
          <text x="518" y="260" fill="#475569" fontSize="10" fontFamily="JetBrains Mono, monospace">
            5 indexes covering WHERE, JOIN &amp; GROUP BY
          </text>
        </svg>
      </section>

      {/* JPQL Query Inspector */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Parameterized JPQL Queries</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Zero string concatenation · Typed BigDecimal &amp; EntryType bindings
            </p>
          </div>
          <div className="flex flex-wrap gap-1 p-1 bg-slate-100 rounded-md">
            {JPQL_QUERIES.map((q) => (
              <button
                key={q.id}
                type="button"
                onClick={() => setActiveQueryId(q.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-blue-700 ${
                  q.id === activeQuery.id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {q.name}
              </button>
            ))}
          </div>
        </div>

        <div className="p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <p className="text-sm text-slate-700">{activeQuery.summary}</p>
            <span className="text-xs font-mono text-slate-500 whitespace-nowrap shrink-0">
              {activeQuery.repository} → {activeQuery.returns}
            </span>
          </div>

          <pre className="bg-slate-950 text-slate-100 rounded-md p-5 text-xs font-mono leading-relaxed overflow-x-auto">
            {activeQuery.jpql}
          </pre>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 font-medium">
                    <th className="py-2 pr-4">Parameter</th>
                    <th className="py-2 pr-4">Type</th>
                    <th className="py-2">Binding Source</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {activeQuery.params.map((p) => (
                    <tr key={p.name}>
                      <td className="py-2.5 pr-4 font-mono text-blue-700 whitespace-nowrap">{p.name}</td>
                      <td className="py-2.5 pr-4 font-mono text-slate-700 whitespace-nowrap">{p.type}</td>
                      <td className="py-2.5 text-slate-600">{p.source}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="bg-slate-50 rounded-md p-4">
              <p className="text-xs font-semibold text-slate-900">Index &amp; Plan Note</p>
              <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">{activeQuery.indexUsage}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Index coverage matrix */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">Index &amp; Constraint Coverage</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Asserted against INFORMATION_SCHEMA.INDEXES in LedgerJpaServiceTest
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-500 font-medium">
                <th className="py-2.5 px-6 whitespace-nowrap">Table</th>
                <th className="py-2.5 px-4 whitespace-nowrap">Constraint / Index Name</th>
                <th className="py-2.5 px-4 whitespace-nowrap">Columns</th>
                <th className="py-2.5 px-4 whitespace-nowrap">Kind</th>
                <th className="py-2.5 px-6">Query Clause Served</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {INDEX_SPECS.map((idx) => (
                <tr key={idx.name} className="hover:bg-slate-50/70">
                  <td className="py-3 px-6 font-mono text-slate-700 whitespace-nowrap">{idx.table}</td>
                  <td className="py-3 px-4 font-mono text-slate-900 whitespace-nowrap">{idx.name}</td>
                  <td className="py-3 px-4 font-mono text-slate-700 whitespace-nowrap">{idx.columns}</td>
                  <td className="py-3 px-4 text-slate-600 whitespace-nowrap">{idx.kind}</td>
                  <td className="py-3 px-6 text-slate-600">{idx.servesClause}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
