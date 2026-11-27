export default function SkeletonLoader({ viewMode }) {
  if (viewMode === 'grid') {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 mb-8">
        {Array.from({ length: 8 }).map((_, idx) => (
          <div key={idx} className="bg-slate-900/20 border border-slate-800 rounded-2xl p-5 h-44 animate-pulse flex flex-col justify-between">
            <div className="flex justify-between items-start">
              <div className="h-10 w-10 bg-slate-800 rounded-xl"></div>
              <div className="h-6 w-12 bg-slate-800 rounded-full"></div>
            </div>
            <div className="space-y-2">
              <div className="h-4 bg-slate-800 rounded w-3/4"></div>
              <div className="h-3 bg-slate-800 rounded w-1/2"></div>
            </div>
            <div className="flex justify-between items-center pt-2">
              <div className="h-6 w-16 bg-slate-800 rounded"></div>
              <div className="h-8 w-8 bg-slate-800 rounded-full"></div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="border border-slate-800 rounded-2xl overflow-hidden bg-slate-900/20 mb-8 animate-pulse">
      <div className="h-12 bg-slate-900/60 border-b border-slate-800"></div>
      {Array.from({ length: 8 }).map((_, idx) => (
        <div key={idx} className="h-14 border-b border-slate-800/40 last:border-0 flex items-center px-6 justify-between">
          <div className="flex items-center gap-4 w-1/3">
            <div className="h-8 w-8 bg-slate-800 rounded-lg"></div>
            <div className="h-4 bg-slate-800 rounded w-3/4"></div>
          </div>
          <div className="h-4 bg-slate-800 rounded w-12"></div>
          <div className="h-4 bg-slate-800 rounded w-16"></div>
          <div className="h-4 bg-slate-800 rounded w-32"></div>
          <div className="h-8 w-24 bg-slate-800 rounded-lg"></div>
        </div>
      ))}
    </div>
  );
}
