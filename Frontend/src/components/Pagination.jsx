import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function Pagination({
  pagination,
  page,
  setPage,
  limit,
  resumesCount
}) {
  if (!pagination || pagination.totalPages <= 1) return null;

  const showingStart = resumesCount > 0 ? Math.min(resumesCount, (page - 1) * limit + 1) : 0;
  const showingEnd = Math.min(pagination.total, page * limit);

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 py-4 border-t border-slate-900">
      {/* Left: pagination info */}
      <span className="text-xs font-medium text-slate-500">
        Showing <span className="text-slate-300 font-bold">{showingStart}</span> to{' '}
        <span className="text-slate-300 font-bold">{showingEnd}</span> of{' '}
        <span className="text-slate-300 font-bold">{pagination.total}</span> resumes
      </span>

      {/* Right: navigation buttons */}
      <div className="flex items-center gap-1 bg-slate-950 p-1 border border-slate-900 rounded-xl">
        <button
          onClick={() => setPage((p) => Math.max(p - 1, 1))}
          disabled={!pagination.hasPreviousPage}
          className="p-2 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white disabled:text-slate-300 dark:disabled:text-slate-600 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-900 transition-all disabled:cursor-not-allowed cursor-pointer"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        {/* Page Numbers */}
        {Array.from({ length: pagination.totalPages }).map((_, index) => {
          const pageNum = index + 1;
          
          // Responsive page showing logic (first, last, and window around current page)
          if (
            pageNum === 1 ||
            pageNum === pagination.totalPages ||
            Math.abs(pageNum - page) <= 1
          ) {
            return (
              <button
                key={pageNum}
                onClick={() => setPage(pageNum)}
                className={`px-3 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  page === pageNum
                    ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-900'
                }`}
              >
                {pageNum}
              </button>
            );
          }
          
          // Ellipses rendering
          if (pageNum === 2 || pageNum === pagination.totalPages - 1) {
            return (
              <span key={pageNum} className="text-slate-400 dark:text-slate-600 px-1 text-xs font-bold">
                ...
              </span>
            );
          }
          
          return null;
        })}

        <button
          onClick={() => setPage((p) => Math.min(p + 1, pagination.totalPages))}
          disabled={!pagination.hasNextPage}
          className="p-2 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white disabled:text-slate-300 dark:disabled:text-slate-600 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-900 transition-all disabled:cursor-not-allowed cursor-pointer"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
