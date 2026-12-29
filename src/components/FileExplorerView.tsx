import { Check, Copy, Download, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  GROUP_ORDER,
  PROJECT_FILES,
  downloadSingleFile,
  type ProjectFile,
} from '../data/projectFiles';

interface FileExplorerViewProps {
  selectedPath: string;
  onSelectPath: (path: string) => void;
}

export function FileExplorerView({ selectedPath, onSelectPath }: FileExplorerViewProps) {
  const [search, setSearch] = useState('');
  const [copied, setCopied] = useState(false);

  const filteredFiles = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return PROJECT_FILES;
    return PROJECT_FILES.filter(
      (file) =>
        file.path.toLowerCase().includes(q) ||
        file.summary.toLowerCase().includes(q) ||
        file.content.toLowerCase().includes(q)
    );
  }, [search]);

  const groupedFiles = useMemo(() => {
    const map = new Map<string, ProjectFile[]>();
    for (const group of GROUP_ORDER) {
      const items = filteredFiles.filter((f) => f.group === group);
      if (items.length > 0) map.set(group, items);
    }
    return map;
  }, [filteredFiles]);

  const activeFile =
    PROJECT_FILES.find((f) => f.path === selectedPath) ?? filteredFiles[0] ?? PROJECT_FILES[0];

  const lines = useMemo(() => activeFile.content.split('\n'), [activeFile]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeFile.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Project Explorer</h1>
        <p className="text-sm text-slate-600 mt-1">
          Inspect live project files loaded directly from the workspace repository.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* File Tree Column */}
        <div className="lg:col-span-4 xl:col-span-3 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="p-3 border-b border-slate-200">
            <label htmlFor="file-search" className="sr-only">
              Search project files
            </label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="file-search"
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter files or symbols..."
                className="w-full pl-8 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 focus:bg-white transition-colors"
              />
            </div>
          </div>

          <div className="max-h-[640px] overflow-y-auto divide-y divide-slate-100">
            {groupedFiles.size === 0 ? (
              <div className="px-4 py-8 text-center">
                <p className="text-xs text-slate-500">No files match &ldquo;{search}&rdquo;.</p>
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="mt-2 text-xs font-medium text-blue-700 hover:underline"
                >
                  Clear filter
                </button>
              </div>
            ) : (
              Array.from(groupedFiles.entries()).map(([group, files]) => (
                <div key={group} className="py-2">
                  <p className="px-4 py-1.5 text-[11px] font-semibold text-slate-500">{group}</p>
                  {files.map((file) => {
                    const isActive = file.path === activeFile.path;
                    return (
                      <button
                        key={file.path}
                        type="button"
                        onClick={() => onSelectPath(file.path)}
                        className={`w-full text-left px-4 py-2 text-xs transition-colors flex items-center justify-between gap-2 focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-blue-700 ${
                          isActive
                            ? 'bg-blue-50 text-blue-800 font-medium'
                            : 'text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <span className="font-mono truncate">{file.name}</span>
                        <span className="text-[11px] font-mono tabular-nums text-slate-400 shrink-0">
                          {file.lineCount}
                        </span>
                      </button>
                    );
                  })}
                </div>
              ))
            )}
          </div>
        </div>

        {/* Code Viewer Column */}
        <div className="lg:col-span-8 xl:col-span-9 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm font-mono font-medium text-slate-900 truncate">
                {activeFile.path}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                {activeFile.summary} · {activeFile.lineCount} lines ·{' '}
                {(activeFile.bytes / 1024).toFixed(1)} KB
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-blue-700"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-green-700" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
              <button
                type="button"
                onClick={() => downloadSingleFile(activeFile)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-blue-700"
              >
                <Download className="w-3.5 h-3.5" />
                Save File
              </button>
            </div>
          </div>

          <div className="overflow-x-auto max-h-[640px] overflow-y-auto bg-slate-950 text-slate-100">
            <table className="w-full border-collapse font-mono text-xs leading-6">
              <tbody>
                {lines.map((line, index) => (
                  <tr key={index} className="hover:bg-slate-900/70">
                    <td className="select-none text-right pr-4 pl-4 text-slate-500 tabular-nums align-top w-12">
                      {index + 1}
                    </td>
                    <td className="pr-6 whitespace-pre text-slate-100">{line || ' '}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
