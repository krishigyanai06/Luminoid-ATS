import { Search, Filter, FileText, UploadCloud, ArrowRight } from 'lucide-react';

export default function EmptyState({
  isInitialPrompt = false,
  onQuickFilter,
  debouncedSearch,
  type,
  dateFilter,
  sourceFilter,
  setSearch,
  setType,
  setDateFilter,
  setSourceFilter,
  isRanked,
  hasQuery,
}) {
  if (isInitialPrompt) {
    return (
      <div className="my-auto text-center py-16 px-6 bg-slate-900/10 dark:bg-slate-900/30 border border-dashed border-slate-300 dark:border-slate-800 rounded-3xl p-8 max-w-lg mx-auto shadow-sm">
        <div className="h-14 w-14 rounded-2xl bg-purple-500/10 border border-purple-500/20 text-purple-600 dark:text-purple-400 flex items-center justify-center mx-auto mb-4 shadow-sm">
          <Filter className="h-6 w-6" />
        </div>
        <h3 className="text-xl font-bold text-slate-900 dark:text-white">
          Apply a filter to view resumes
        </h3>
        <p className="text-slate-500 dark:text-slate-400 text-sm mt-2 leading-relaxed">
          Use the search bar, file format tabs, or candidate attribute filters above to discover matching candidates.
        </p>
      </div>
    );
  }

  return (
    <div className="my-auto text-center py-16 bg-slate-900/10 border border-dashed border-slate-800 rounded-2xl p-8 max-w-md mx-auto">
      <div className="h-12 w-12 rounded-full bg-slate-900 border border-slate-800 text-slate-400 flex items-center justify-center mx-auto mb-4">
        <Search className="h-5 w-5" />
      </div>
      <h3 className="text-lg font-semibold text-slate-900 dark:text-white">{isRanked && hasQuery ? 'No matching resumes' : 'No resumes found'}</h3>
      <p className="text-slate-500 dark:text-slate-400 text-sm mt-1 leading-relaxed">
        {isRanked && hasQuery
          ? 'No candidate satisfied all of the requested search conditions. Try relaxing the experience, location, or role terms.'
          : "We couldn't find any documents matching your filters. Try clearing search keywords or choosing a different type."}
      </p>
      {(debouncedSearch || type || dateFilter || sourceFilter) && (
        <button
          onClick={() => {
            setSearch('');
            setType('');
            if (setDateFilter) setDateFilter('');
            if (setSourceFilter) setSourceFilter('');
          }}
          className="mt-4 px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white text-xs font-semibold rounded-lg shadow-sm transition-all cursor-pointer"
        >
          Reset Filters
        </button>
      )}
    </div>
  );
}
