import { Search, X, LayoutGrid, LayoutList, RefreshCw, SlidersHorizontal, Database, Target, RotateCcw, Filter, Calendar, UploadCloud } from 'lucide-react';

const controlClass = 'w-full rounded-xl border border-slate-800/90 bg-slate-950/80 px-3.5 py-2.5 text-sm text-slate-200 placeholder:text-slate-500 transition-all duration-200 focus:border-purple-500/70 focus:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-purple-500/20';
const filterClass = `${controlClass} h-10`;

export default function Toolbar({
  search, setSearch, type, setType,
  locationFilter, setLocationFilter, educationFilter, setEducationFilter,
  minYearsFilter, setMinYearsFilter, skillsFilter, setSkillsFilter,
  dateFilter, setDateFilter,
  sourceFilter, setSourceFilter,
  showAll, setShowAll,
  limit, setLimit, viewMode, setViewMode, setPage, onRefresh, isLoading,
  jobQuery, setJobQuery, onRank, canRank, isRanking, isRanked, onClearRank,
  onIndex, onForceIndex, isIndexing, indexMessage, queryDetails,
  onOpenUpload,
}) {
  const tabs = [
    { id: '', label: 'All' },
    { id: 'pdf', label: 'PDF' },
    { id: 'docx', label: 'DOCX' },
    { id: 'doc', label: 'DOC' },
  ];

  const clearFilters = () => {
    setLocationFilter('');
    setEducationFilter('');
    setMinYearsFilter('');
    setSkillsFilter('');
    if (setDateFilter) setDateFilter('');
    if (setSourceFilter) setSourceFilter('');
    setSearch('');
    setType('');
    if (setShowAll) setShowAll(false);
    if (onClearRank) onClearRank();
  };

  return (
    <section className="relative mb-8 overflow-hidden rounded-2xl border border-slate-800/80 bg-slate-900/60 p-5 shadow-2xl backdrop-blur-xl sm:p-6">
      {/* Background glow accents */}
      <div className="pointer-events-none absolute -right-20 -top-20 h-60 w-60 rounded-full bg-purple-600/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 left-1/3 h-52 w-52 rounded-full bg-indigo-600/10 blur-3xl" />

      <div className="relative flex flex-col gap-5">
        {/* Top Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800/60 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-purple-500/30 bg-purple-500/10 text-purple-400 shadow-inner">
              <SlidersHorizontal className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h2 className="text-base font-bold tracking-tight text-slate-100">Recruiter Filters & ATS Ranking</h2>
                {isRanked && (
                  <span className="inline-flex items-center rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                    ATS Ranking Active
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400">Filter, search, and rank candidate resumes using intelligent ATS keyphrase matching.</p>
            </div>
          </div>
          {isRanked && (
            <button
              onClick={onClearRank}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-800/50 px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 transition hover:border-slate-300 dark:hover:border-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white shadow-sm cursor-pointer"
            >
              <X className="h-3.5 w-3.5 text-slate-400 dark:text-slate-400" /> Clear ranking
            </button>
          )}
        </div>

        {/* Card 1: Job Description / ATS Ranking Matcher */}
        <div className="flex flex-col gap-3 rounded-xl border border-slate-800/80 bg-slate-950/40 p-4">
          <div className="flex items-center justify-between">
            <label className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-purple-400">
             Job Description / Keywords Matcher
            </label>
            <span className="rounded-md border border-slate-800 bg-slate-900/80 px-2 py-0.5 text-[10px] font-medium text-slate-400">
              Optional JD
            </span>
          </div>

          <textarea
            value={jobQuery}
            onChange={(e) => {
              const value = e.target.value;
              setJobQuery(value);
              if (!value.trim() && isRanked) onClearRank();
            }}
            rows={3}
            placeholder="Paste job description text, required skills, or key requirements here for AI resume ranking..."
            className={`${controlClass} resize-y leading-relaxed`}
          />
        </div>

        {/* Card 2: Search Candidates & Document Format Tabs */}
        <div className="flex flex-col gap-3 rounded-xl border border-slate-800/80 bg-slate-950/40 p-4">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-400">
            <span className="flex items-center gap-1.5"><Search className="h-3.5 w-3.5 text-purple-400" /> Search Candidates</span>
            <span className="hidden sm:inline text-[11px] text-slate-500 font-normal">Filter by file type</span>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            {/* Search Input */}
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') onRank(); }}
                placeholder="Search by candidate name, email, phone, or filename..."
                className={`${controlClass} h-10 pl-10 pr-10`}
              />
              {search && (
                <button
                  onClick={() => { setSearch(''); if (isRanked) onClearRank(); }}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:text-slate-500 dark:hover:text-slate-200 dark:hover:bg-slate-800 transition cursor-pointer"
                  aria-label="Clear search"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {/* Document Type Tabs */}
            <div className="flex h-10 items-center shrink-0 rounded-xl border border-slate-800/90 bg-slate-950/70 p-1">
              {tabs.map((tab) => {
                const isActive = tab.id === ''
                  ? Boolean(showAll && !type)
                  : type === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => {
                      if (tab.id === '') {
                        setType('');
                        if (setShowAll) setShowAll(true);
                      } else {
                        setType(tab.id);
                        if (setShowAll) setShowAll(false);
                      }
                      setPage(1);
                    }}
                    className={`rounded-lg px-3.5 py-1 text-xs font-semibold transition-all ${
                      isActive
                        ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-md shadow-purple-950/40'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Card 3: Candidate Attribute Filters & ATS Ranking Action */}
        <div className="flex flex-col gap-4 rounded-xl border border-slate-800/80 bg-slate-950/40 p-4">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
              <Filter className="h-3.5 w-3.5 text-purple-400" /> Candidate Attribute Filters
            </span>
            <span className="text-[11px] text-slate-500">Combined search parameters</span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 items-start">
            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] font-semibold text-slate-400 pl-0.5">Location</label>
              <input
                value={locationFilter}
                onChange={(e) => setLocationFilter(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') onRank(); }}
                placeholder="e.g. Bengaluru"
                className={filterClass}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] font-semibold text-slate-400 pl-0.5">Education Degree</label>
              <select
                value={educationFilter}
                onChange={(e) => setEducationFilter(e.target.value)}
                className={filterClass}
              >
                <option value="">Any education</option>
                <option value="bachelor">Bachelor</option>
                <option value="master">Master</option>
                <option value="phd">PhD</option>
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] font-semibold text-slate-400 pl-0.5">Min Experience</label>
              <select
                value={minYearsFilter}
                onChange={(e) => setMinYearsFilter(e.target.value)}
                className={filterClass}
              >
                <option value="">Any experience</option>
                {[1, 2, 3, 5, 7, 10].map((years) => (
                  <option key={years} value={years}>{years}+ years</option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] font-semibold text-slate-400 pl-0.5">Skills Required</label>
              <input
                value={skillsFilter}
                onChange={(e) => setSkillsFilter(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') onRank(); }}
                placeholder="React, Node.js, AWS"
                className={filterClass}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] font-semibold text-slate-400 pl-0.5 flex items-center gap-1.5">
                <UploadCloud className="h-3.5 w-3.5 text-purple-400" /> Resume Source
              </label>
              <select
                value={sourceFilter || ''}
                onChange={(e) => {
                  if (setSourceFilter) setSourceFilter(e.target.value);
                  setPage(1);
                }}
                className={filterClass}
                title="Filter by resume upload source"
              >
                <option value="">All Resumes</option>
                <option value="manual">Manual Uploads Only</option>
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-semibold text-slate-400 pl-0.5 flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-purple-400" /> Date Added
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const now = new Date();
                      const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
                      if (setDateFilter) setDateFilter(todayStr);
                    }}
                    className="text-[10px] text-slate-400 hover:text-purple-300 transition font-medium cursor-pointer"
                    title="Filter resumes added today"
                  >
                    Today
                  </button>
                  {dateFilter && (
                    <button
                      type="button"
                      onClick={() => {
                        if (setDateFilter) setDateFilter('');
                      }}
                      className="text-[10px] text-purple-400 hover:text-purple-300 transition font-medium cursor-pointer"
                      title="Clear date filter"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>
              <input
                type="date"
                value={dateFilter || ''}
                onChange={(e) => setDateFilter && setDateFilter(e.target.value)}
                className={`${filterClass} cursor-pointer text-xs`}
                title="Select date to filter resumes"
              />
            </div>
          </div>

          {isRanked && queryDetails && (
            <div className="flex flex-wrap items-center gap-2 rounded-lg border border-purple-500/20 bg-purple-500/5 px-3 py-2 text-xs">
              <span className="font-bold uppercase tracking-wider text-slate-400">Applied Rules:</span>
              {queryDetails.requiredSkills?.length > 0 && (
                <span className="rounded border border-purple-500/30 bg-purple-500/10 px-2 py-0.5 text-purple-300 font-medium">
                  Skills: {queryDetails.requiredSkills.join(', ')}
                </span>
              )}
              {queryDetails.years && (
                <span className="rounded border border-indigo-500/30 bg-indigo-500/10 px-2 py-0.5 text-indigo-300 font-medium">
                  {queryDetails.years}+ yrs
                </span>
              )}
              {queryDetails.location && (
                <span className="rounded border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 text-cyan-300 font-medium">
                  {queryDetails.location}
                </span>
              )}
              {queryDetails.education && (
                <span className="rounded border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-emerald-300 font-medium">
                  {queryDetails.education}
                </span>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/60 pt-3">
            <button
              onClick={clearFilters}
              disabled={!locationFilter && !educationFilter && !minYearsFilter && !skillsFilter && !dateFilter && !sourceFilter && !search && !type && !showAll}
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 transition hover:bg-slate-100 dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-slate-200 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset all filters
            </button>

            <div className="flex items-center gap-3">
              {indexMessage && <p className="text-[11px] font-medium text-purple-400">{indexMessage}</p>}
              <button
                onClick={onRank}
                disabled={!canRank || isRanking}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 px-5 py-2.5 text-xs font-bold text-white shadow-lg shadow-purple-950/40 transition-all hover:from-purple-500 hover:to-indigo-500 hover:shadow-purple-900/50 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-slate-800 disabled:from-slate-800 disabled:to-slate-800 disabled:text-slate-500 disabled:shadow-none"
              >
                {isRanking ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Target className="h-4 w-4" />}
                {isRanking ? 'Searching Candidates...' : 'Search Resumes'}
              </button>
            </div>
          </div>
        </div>

        {/* Card 4: Results Page Size, View Switcher & Action Controls */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-800/80 bg-slate-950/40 p-4">
          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">View</span>
            <select
              value={limit}
              onChange={(e) => { setLimit(Number(e.target.value)); setPage(1); }}
              className="h-9 rounded-lg border border-slate-800 bg-slate-950/80 px-3 text-xs font-semibold text-slate-300 focus:border-purple-500 focus:outline-none"
            >
              {[10, 20, 50, 100].map((v) => (
                <option key={v} value={v}>{v} per page</option>
              ))}
            </select>

            <div className="flex h-9 items-center rounded-lg border border-slate-800 bg-slate-950/80 p-1 gap-1">
              <button
                onClick={() => setViewMode('grid')}
                className={`rounded-md p-1.5 transition ${viewMode === 'grid' ? 'bg-slate-800 text-purple-400 shadow' : 'text-slate-500 hover:text-slate-300'}`}
                title="Grid View"
                aria-label="Grid View"
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`rounded-md p-1.5 transition ${viewMode === 'list' ? 'bg-slate-800 text-purple-400 shadow' : 'text-slate-500 hover:text-slate-300'}`}
                title="List View"
                aria-label="List View"
              >
                <LayoutList className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {onOpenUpload && (
              <button
                onClick={onOpenUpload}
                className="inline-flex h-9 items-center gap-2 rounded-lg bg-gradient-to-r from-purple-600 to-indigo-600 px-3.5 text-xs font-semibold text-white shadow-md shadow-purple-950/20 hover:from-purple-500 hover:to-indigo-500 transition cursor-pointer"
                title="Upload candidate resume document to database"
              >
                <UploadCloud className="h-4 w-4" />
                <span>Upload Resume</span>
              </button>
            )}
            <button
              onClick={onRefresh}
              disabled={isLoading}
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/80 px-3.5 text-xs font-semibold text-slate-700 dark:text-slate-300 transition hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white disabled:opacity-50 shadow-sm cursor-pointer"
              title="Refresh results"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin text-purple-400' : ''}`} />
              <span>Refresh</span>
            </button>
            <button
              onClick={onIndex}
              disabled={isIndexing}
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/80 px-3.5 text-xs font-semibold text-slate-700 dark:text-slate-300 transition hover:border-purple-300 dark:hover:border-purple-500/50 hover:bg-purple-50 dark:hover:bg-slate-800 hover:text-purple-700 dark:hover:text-white disabled:opacity-50 shadow-sm cursor-pointer"
              title="Sync new, changed, and outdated resumes"
            >
              {isIndexing ? <RefreshCw className="h-3.5 w-3.5 animate-spin text-purple-400" /> : <Database className="h-3.5 w-3.5 text-purple-400" />}
              <span>{isIndexing ? 'Sync Index' : 'Sync Index'}</span>
            </button>
            <button
              onClick={onForceIndex}
              disabled={isIndexing}
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-purple-200 dark:border-purple-500/30 bg-purple-50 dark:bg-purple-500/10 px-3.5 text-xs font-semibold text-purple-700 dark:text-purple-300 transition hover:bg-purple-100 dark:hover:bg-purple-500/20 hover:text-purple-800 dark:hover:text-white disabled:opacity-50 shadow-sm cursor-pointer"
              title="Force reparse every resume"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isIndexing ? 'animate-spin' : ''}`} />
              <span>Reindex All</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
