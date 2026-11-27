import { X } from 'lucide-react';

const formatDateBadge = (dateStr) => {
  if (!dateStr) return '';
  const [year, month, day] = dateStr.split('-').map(Number);
  if (!year || !month || !day) return dateStr;
  const date = new Date(year, month - 1, day);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

export default function ActiveFilters({
  debouncedSearch,
  setSearch,
  type,
  setType,
  dateFilter,
  setDateFilter,
  sourceFilter,
  setSourceFilter,
}) {
  if (!debouncedSearch && !type && !dateFilter && !sourceFilter) return null;

  return (
    <div className="flex flex-wrap items-center gap-2 mb-4 text-xs">
      <span className="text-slate-500 font-bold uppercase text-[10px] tracking-wider">Active Filters:</span>
      {debouncedSearch && (
        <span className="flex items-center gap-1.5 bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20 px-2.5 py-1 rounded-lg font-medium">
          Search: "{debouncedSearch}"
          <button
            onClick={() => setSearch('')}
            className="p-0.5 rounded hover:bg-black/10 dark:hover:bg-white/20 text-purple-700 dark:text-purple-300 hover:text-purple-900 dark:hover:text-white transition cursor-pointer"
            aria-label="Clear search filter"
          >
            <X className="h-3 w-3" />
          </button>
        </span>
      )}
      {type && (
        <span className="flex items-center gap-1.5 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 px-2.5 py-1 rounded-lg uppercase font-medium">
          Format: {type}
          <button
            onClick={() => setType('')}
            className="p-0.5 rounded hover:bg-black/10 dark:hover:bg-white/20 text-indigo-700 dark:text-indigo-300 hover:text-indigo-900 dark:hover:text-white transition cursor-pointer"
            aria-label="Clear format filter"
          >
            <X className="h-3 w-3" />
          </button>
        </span>
      )}
      {dateFilter && (
        <span className="flex items-center gap-1.5 bg-cyan-500/10 text-cyan-700 dark:text-cyan-400 border border-cyan-500/20 px-2.5 py-1 rounded-lg font-medium">
          Date: {formatDateBadge(dateFilter)}
          <button
            onClick={() => {
              if (setDateFilter) setDateFilter('');
            }}
            className="p-0.5 rounded hover:bg-black/10 dark:hover:bg-white/20 text-cyan-800 dark:text-cyan-300 hover:text-cyan-950 dark:hover:text-white transition cursor-pointer"
            title="Clear date filter"
            aria-label="Clear date filter"
          >
            <X className="h-3 w-3" />
          </button>
        </span>
      )}
      {sourceFilter && (
        <span className="flex items-center gap-1.5 bg-violet-500/10 text-violet-700 dark:text-violet-300 border border-violet-500/20 px-2.5 py-1 rounded-lg font-medium">
          Source: {sourceFilter === 'manual' ? 'Manual Uploads' : 'Server Resumes'}
          <button
            onClick={() => {
              if (setSourceFilter) setSourceFilter('');
            }}
            className="p-0.5 rounded hover:bg-black/10 dark:hover:bg-white/20 text-violet-800 dark:text-violet-200 hover:text-violet-950 dark:hover:text-white transition cursor-pointer"
            title="Clear source filter"
            aria-label="Clear source filter"
          >
            <X className="h-3 w-3" />
          </button>
        </span>
      )}
      <button
        onClick={() => {
          setSearch('');
          setType('');
          if (setDateFilter) setDateFilter('');
          if (setSourceFilter) setSourceFilter('');
        }}
        className="text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:underline ml-1 font-medium cursor-pointer transition"
      >
        Clear all
      </button>
    </div>
  );
}
