import React, { useMemo, useState } from 'react';
import { SearchIcon, ChevronLeftIcon, ChevronRightIcon, ChevronsUpDownIcon, ChevronUpIcon, ChevronDownIcon } from 'lucide-react';
export interface Column<T> {
  key: string;
  header: string;
  sortable?: boolean;
  render?: (item: T) => React.ReactNode;
  className?: string;
}
interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  searchable?: boolean;
  searchPlaceholder?: string;
  pageSize?: number;
  onRowClick?: (item: T) => void;
}
export function DataTable<T extends Record<string, any>>({
  columns,
  data,
  searchable = true,
  searchPlaceholder = 'Search...',
  pageSize = 8,
  onRowClick
}: DataTableProps<T>) {
  const [search, setSearch] = useState('');
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState(0);
  const filtered = useMemo(() => {
    if (!search.trim()) return data;
    const q = search.toLowerCase();
    return data.filter((item) => columns.some((col) => {
      const val = item[col.key];
      return val != null && String(val).toLowerCase().includes(q);
    }));
  }, [data, search, columns]);
  const sorted = useMemo(() => {
    if (!sortKey) return filtered;
    return [...filtered].sort((a, b) => {
      const aVal = a[sortKey];
      const bVal = b[sortKey];
      if (aVal == null) return 1;
      if (bVal == null) return -1;
      const cmp = typeof aVal === 'number' ? aVal - (bVal as number) : String(aVal).localeCompare(String(bVal));
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [filtered, sortKey, sortDir]);
  const totalPages = Math.ceil(sorted.length / pageSize);
  const paged = sorted.slice(page * pageSize, (page + 1) * pageSize);
  const handleSort = (key: string) => {
    if (sortKey === key) {
      setSortDir((prev) => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  };
  return <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      {searchable && <div className="p-4 border-b border-slate-100">
          <div className="relative max-w-sm">
            <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input type="text" placeholder={searchPlaceholder} value={search} onChange={(e) => {
          setSearch(e.target.value);
          setPage(0);
        }} className="w-full pl-9 pr-4 py-2 text-sm border border-slate-200 rounded-lg bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400 transition-colors" />
          </div>
        </div>}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-100">
              {columns.map((col) => <th key={col.key} className={`px-4 py-3 text-left font-semibold text-slate-600 bg-slate-50/50 ${col.className || ''} ${col.sortable ? 'cursor-pointer select-none hover:text-slate-900' : ''}`} onClick={() => col.sortable && handleSort(col.key)}>
                  <div className="flex items-center gap-1">
                    {col.header}
                    {col.sortable && <span className="text-slate-300">
                        {sortKey === col.key ? sortDir === 'asc' ? <ChevronUpIcon className="h-3.5 w-3.5" /> : <ChevronDownIcon className="h-3.5 w-3.5" /> : <ChevronsUpDownIcon className="h-3.5 w-3.5" />}
                      </span>}
                  </div>
                </th>)}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {paged.length === 0 ? <tr>
                <td colSpan={columns.length} className="px-4 py-12 text-center text-slate-400">
                  No results found
                </td>
              </tr> : paged.map((item, i) => <tr key={i} className={`transition-colors ${onRowClick ? 'cursor-pointer hover:bg-slate-50' : ''}`} onClick={() => onRowClick?.(item)}>
                  {columns.map((col) => <td key={col.key} className={`px-4 py-3 text-slate-700 ${col.className || ''}`}>
                      {col.render ? col.render(item) : item[col.key]}
                    </td>)}
                </tr>)}
          </tbody>
        </table>
      </div>
      {totalPages > 1 && <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100">
          <p className="text-xs text-slate-500">
            Showing {page * pageSize + 1}–
            {Math.min((page + 1) * pageSize, sorted.length)} of {sorted.length}
          </p>
          <div className="flex items-center gap-1">
            <button onClick={() => setPage((p) => Math.max(0, p - 1))} disabled={page === 0} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors" aria-label="Previous page">
              <ChevronLeftIcon className="h-4 w-4" />
            </button>
            {Array.from({
          length: totalPages
        }, (_, i) => <button key={i} onClick={() => setPage(i)} className={`min-w-[32px] h-8 rounded-lg text-xs font-medium transition-colors ${page === i ? 'bg-teal-600 text-white' : 'text-slate-600 hover:bg-slate-100'}`}>
                  {i + 1}
                </button>)}
            <button onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))} disabled={page === totalPages - 1} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors" aria-label="Next page">
              <ChevronRightIcon className="h-4 w-4" />
            </button>
          </div>
        </div>}
    </div>;
}