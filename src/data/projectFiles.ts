import JSZip from 'jszip';

export interface ProjectFile {
  path: string;
  name: string;
  group: FileGroup;
  language: string;
  summary: string;
  content: string;
  lineCount: number;
  bytes: number;
  executable?: boolean;
}

export type FileGroup =
  | 'Configuration & Build'
  | 'Domain & DTOs'
  | 'Repositories & Service'
  | 'Tests & CI'
  | 'Scripts & Docs';

const rootFiles = import.meta.glob<string>(
  ['/pom.xml', '/README.md', '/run.sh', '/.gitignore', '/config/application.properties', '/.github/workflows/ci.yml'],
  { query: '?raw', import: 'default', eager: true }
);

const javaMainFiles = import.meta.glob<string>(
  ['/src/main/java/**/*.java'],
  { query: '?raw', import: 'default', eager: true }
);

const javaTestFiles = import.meta.glob<string>(
  ['/src/test/java/**/*.java', '/src/test/resources/**/*.properties'],
  { query: '?raw', import: 'default', eager: true }
);

const FILE_SUMMARIES: Record<string, { group: FileGroup; summary: string }> = {
  'pom.xml': {
    group: 'Configuration & Build',
    summary: 'Maven build descriptor for Java 21, Spring Boot 3.4.2, Data JPA, Validation, H2, and Test.',
  },
  'config/application.properties': {
    group: 'Configuration & Build',
    summary: 'Externalized datasource (no hardcoded credentials), Hibernate batch_size=1000, hygiene bounds, and budgets.',
  },
  '.gitignore': {
    group: 'Configuration & Build',
    summary: 'Ignore rules for Maven target/, H2 *.mv.db files, IDE metadata, Node/Vite build output, and .env secrets.',
  },
  'src/main/java/com/finance/tracker/PersonalFinanceTrackerApplication.java': {
    group: 'Configuration & Build',
    summary: 'Spring Boot entry point enabling strongly typed AppProperties binding.',
  },
  'src/main/java/com/finance/tracker/config/AppProperties.java': {
    group: 'Configuration & Build',
    summary: 'Validated Java 21 record binding datasetSize, batchSize, length bounds, and seed/query budgets.',
  },
  'src/main/java/com/finance/tracker/domain/EntryType.java': {
    group: 'Domain & DTOs',
    summary: 'Classification enum distinguishing INCOME and EXPENSE ledger records.',
  },
  'src/main/java/com/finance/tracker/domain/Category.java': {
    group: 'Domain & DTOs',
    summary: 'Normalized category entity with unique (name, entry_type) constraint, indexes, and sequence generator.',
  },
  'src/main/java/com/finance/tracker/domain/LedgerEntry.java': {
    group: 'Domain & DTOs',
    summary: 'Indexed transaction entity with sequence allocationSize=1000 matching JDBC batch size.',
  },
  'src/main/java/com/finance/tracker/dto/CategoryAggregate.java': {
    group: 'Domain & DTOs',
    summary: 'JPQL constructor-expression record computing income, expense, and net totals per category.',
  },
  'src/main/java/com/finance/tracker/dto/OverallTotals.java': {
    group: 'Domain & DTOs',
    summary: 'JPQL summary record for full-range entry count, income, expense, and net balance.',
  },
  'src/main/java/com/finance/tracker/dto/SeedMetrics.java': {
    group: 'Domain & DTOs',
    summary: 'Result record capturing categories seeded, rows inserted, batch size, seedMs, and budget.',
  },
  'src/main/java/com/finance/tracker/dto/TimedResult.java': {
    group: 'Domain & DTOs',
    summary: 'Generic wrapper pairing query results with System.nanoTime() queryMs and budget.',
  },
  'src/main/java/com/finance/tracker/repository/CategoryRepository.java': {
    group: 'Repositories & Service',
    summary: 'Spring Data JPA repository for Category lookups and escaped-LIKE JPQL name search.',
  },
  'src/main/java/com/finance/tracker/repository/LedgerEntryRepository.java': {
    group: 'Repositories & Service',
    summary: 'Parameterized JPQL aggregations, range summaries, and paginated JOIN FETCH searches.',
  },
  'src/main/java/com/finance/tracker/service/InputHygiene.java': {
    group: 'Repositories & Service',
    summary: 'Control-character stripping, trimming, length clamping, LIKE wildcard escaping, and BigDecimal validation.',
  },
  'src/main/java/com/finance/tracker/service/LedgerJpaService.java': {
    group: 'Repositories & Service',
    summary: 'Batched 75,000-row seeding with flush/clear cycles, input hygiene, and timed JPQL queries.',
  },
  'src/main/java/com/finance/tracker/runner/FinanceTrackerRunner.java': {
    group: 'Repositories & Service',
    summary: 'CommandLineRunner executing seeding and logging measured seedMs, queryMs, and aggregates.',
  },
  'src/test/resources/application-test.properties': {
    group: 'Tests & CI',
    summary: 'Test profile properties for H2 PostgreSQL mode with ddl-auto=create-drop and seed-on-startup=false.',
  },
  'src/test/java/com/finance/tracker/InputHygieneTest.java': {
    group: 'Tests & CI',
    summary: 'Unit tests verifying sanitization, wildcard escaping, BigDecimal bounds, and date validation.',
  },
  'src/test/java/com/finance/tracker/LedgerJpaServiceTest.java': {
    group: 'Tests & CI',
    summary: '@DataJpaTest suite enforcing 75k timing budgets, SQLi defense, hygiene rules, and index presence.',
  },
  '.github/workflows/ci.yml': {
    group: 'Tests & CI',
    summary: 'GitHub Actions workflow running Maven tests with caching on every push.',
  },
  'run.sh': {
    group: 'Scripts & Docs',
    summary: 'Executable one-command test and run script validating Java 21+, Maven, and config file.',
  },
  'README.md': {
    group: 'Scripts & Docs',
    summary: 'Architecture, timing budgets, entity/JPQL design notes, security check, and trade-offs report.',
  },
};

function detectLanguage(path: string): string {
  if (path.endsWith('.java')) return 'java';
  if (path.endsWith('.xml')) return 'xml';
  if (path.endsWith('.properties')) return 'properties';
  if (path.endsWith('.yml') || path.endsWith('.yaml')) return 'yaml';
  if (path.endsWith('.sh')) return 'bash';
  if (path.endsWith('.md')) return 'markdown';
  return 'text';
}

function normalizePath(rawPath: string): string {
  return rawPath.startsWith('/') ? rawPath.slice(1) : rawPath;
}

const rawMerged: Record<string, string> = {
  ...rootFiles,
  ...javaMainFiles,
  ...javaTestFiles,
};

export const GROUP_ORDER: FileGroup[] = [
  'Configuration & Build',
  'Domain & DTOs',
  'Repositories & Service',
  'Tests & CI',
  'Scripts & Docs',
];

export const PROJECT_FILES: ProjectFile[] = Object.entries(rawMerged)
  .map(([rawPath, content]) => {
    const cleanPath = normalizePath(rawPath);
    const meta = FILE_SUMMARIES[cleanPath];
    const parts = cleanPath.split('/');
    const name = parts[parts.length - 1];
    return {
      path: cleanPath,
      name,
      group: meta?.group ?? 'Configuration & Build',
      language: detectLanguage(cleanPath),
      summary: meta?.summary ?? 'Project source file.',
      content,
      lineCount: content.split('\n').length,
      bytes: new TextEncoder().encode(content).length,
      executable: cleanPath === 'run.sh',
    };
  })
  .sort((a, b) => {
    const groupDiff = GROUP_ORDER.indexOf(a.group) - GROUP_ORDER.indexOf(b.group);
    if (groupDiff !== 0) return groupDiff;
    return a.path.localeCompare(b.path);
  });

export const PROJECT_STATS = {
  fileCount: PROJECT_FILES.length,
  javaFileCount: PROJECT_FILES.filter((f) => f.language === 'java').length,
  totalLines: PROJECT_FILES.reduce((sum, f) => sum + f.lineCount, 0),
  totalBytes: PROJECT_FILES.reduce((sum, f) => sum + f.bytes, 0),
};

export async function downloadProjectZip(): Promise<void> {
  const zip = new JSZip();
  for (const file of PROJECT_FILES) {
    zip.file(file.path, file.content, file.executable ? { unixPermissions: '755' } : undefined);
  }
  const blob = await zip.generateAsync({ type: 'blob', platform: 'UNIX' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'personal-finance-tracker-jpa-level27.zip';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

export function downloadSingleFile(file: ProjectFile): void {
  const blob = new Blob([file.content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = file.name;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
