import { useState, useEffect, useCallback, useMemo } from 'react';
import { AlertTriangle } from 'lucide-react';
import Swal from 'sweetalert2';
import 'sweetalert2/dist/sweetalert2.min.css';

import Header from './components/Header';
import StatsCards from './components/StatsCards';
import Toolbar from './components/Toolbar';
import ActiveFilters from './components/ActiveFilters';
import SkeletonLoader from './components/SkeletonLoader';
import EmptyState from './components/EmptyState';
import ResumeGrid from './components/ResumeGrid';
import ResumeList from './components/ResumeList';
import Pagination from './components/Pagination';
import ResumeDetailModal from './components/ResumeDetailModal';
import ResumeUploadModal from './components/ResumeUploadModal';
import LoginForm from './components/LoginForm';
import ProfilePage from './components/ProfilePage';

/* API synchronization effects intentionally update loading/data state. */
/* eslint-disable react-hooks/set-state-in-effect */

function getSessionUser(token) {
  try {
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(payload.padEnd(payload.length + ((4 - (payload.length % 4)) % 4), '=')));
  } catch {
    return {};
  }
}

function getStoredUser() {
  try { return JSON.parse(localStorage.getItem('ats_user') || '{}'); } catch { return {}; }
}

function App() {
  // Connection states
  // In Vite development, use the proxy so localhost works even when the API
  // runs on another port. Production keeps using the configured API URL.
  const apiUrl = import.meta.env.DEV ? '' : (import.meta.env.VITE_API_URL || window.location.origin);
  const [accessToken, setAccessToken] = useState(() => localStorage.getItem('ats_access_token') || '');
  const [account, setAccount] = useState(getStoredUser);
  const [isLightMode, setIsLightMode] = useState(() => localStorage.getItem('ats_theme') === 'light');
  const [activeView, setActiveView] = useState('dashboard');
  const [connectionStatus, setConnectionStatus] = useState('idle'); // idle, checking, connected, failed
  const [, setConnectionError] = useState('');
  
  // App data states
  const [resumes, setResumes] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,
    hasNextPage: false,
    hasPreviousPage: false
  });
  
  // Filters & Query parameters
  const [search, setSearch] = useState('');
  const [type, setType] = useState(''); // '' (All), 'pdf', 'doc', 'docx'
  const [locationFilter, setLocationFilter] = useState('');
  const [educationFilter, setEducationFilter] = useState('');
  const [minYearsFilter, setMinYearsFilter] = useState('');
  const [skillsFilter, setSkillsFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [sourceFilter, setSourceFilter] = useState(''); // '' (All), 'manual', 'server'
  const [showAll, setShowAll] = useState(false);
  const [jobQuery, setJobQuery] = useState('');
  const [isRanked, setIsRanked] = useState(false);
  const [rankTrigger, setRankTrigger] = useState(0);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [viewMode, setViewMode] = useState(() => localStorage.getItem('ats_view_mode') || 'grid'); // grid, list

  // UX states
  const [isLoading, setIsLoading] = useState(false);
  const [stats, setStats] = useState({ total: 0, pdf: 0, doc: 0, docx: 0 });
  const [copiedId, setCopiedId] = useState(null);
  const [downloadingId, setDownloadingId] = useState(null);
  const [selectedResume, setSelectedResume] = useState(null);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [isRanking, setIsRanking] = useState(false);
  const [isIndexing, setIsIndexing] = useState(false);
  const [indexMessage, setIndexMessage] = useState('');
  const [dataError, setDataError] = useState('');
  const [isAuthError, setIsAuthError] = useState(false);
  const [searchDetails, setSearchDetails] = useState(null);
  const [queryDetails, setQueryDetails] = useState(null);
  const sessionUser = { ...getSessionUser(accessToken), ...account };

  useEffect(() => {
    localStorage.setItem('ats_theme', isLightMode ? 'light' : 'dark');
  }, [isLightMode]);

  const getAuthHeaders = useCallback(() => ({
    Authorization: `Bearer ${accessToken}`,
  }), [accessToken]);

  const handleLogout = useCallback((dueToAuthError = false) => {
    localStorage.removeItem('ats_access_token');
    localStorage.removeItem('ats_user');
    localStorage.removeItem('ats_api_key');
    setAccessToken('');
    setAccount({});
    setConnectionStatus('failed');
    setResumes([]);
    setActiveView('dashboard');
    if (dueToAuthError) setIsAuthError(true);
  }, []);

  // Save view mode
  useEffect(() => {
    localStorage.setItem('ats_view_mode', viewMode);
  }, [viewMode]);

  // Connection validation
  const validateConnection = useCallback(async (url) => {
    setConnectionStatus('checking');
    setConnectionError('');
    
    try {
      // Step 1: Check general server health
      const cleanUrl = url ? url.replace(/\/$/, '') : '';
      const healthRes = await fetch(`${cleanUrl}/health`).catch(() => {
        throw new Error('Network error. Make sure the API server is running and accessible.');
      });
      
      if (!healthRes.ok) {
        throw new Error(`Server returned health status ${healthRes.status}.`);
      }
      
      // Step 2: Check authentication on protected resumes endpoint
      const authRes = await fetch(`${cleanUrl}/api/resumes?limit=1`, {
        headers: { Authorization: `Bearer ${accessToken}` }
      }).catch(() => {
        throw new Error('Failed to connect to authentication route.');
      });
      
      if (authRes.status === 401 || authRes.status === 403) {
        // Token expired or invalid: clear session and redirect to login
        handleLogout(true);
        return false;
      }
      
      if (!authRes.ok) {
        throw new Error(`Auth check failed with status code ${authRes.status}.`);
      }
      
      setConnectionStatus('connected');
      return true;
    } catch (err) {
      setConnectionStatus('failed');
      setConnectionError(err.message || 'Connection failed.');
      return false;
    }
  }, [accessToken, handleLogout]);

  // Initialize connection
  useEffect(() => {
    if (accessToken) validateConnection(apiUrl);
    else setConnectionStatus('failed');
  }, [apiUrl, accessToken, validateConnection]);

  const handleLogin = async (username, password) => {
    const cleanUrl = apiUrl.replace(/\/$/, '');
    const response = await fetch(`${cleanUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || !result.success) throw new Error(result.message || 'Login failed');
    localStorage.setItem('ats_access_token', result.token);
    localStorage.setItem('ats_user', JSON.stringify(result.user || {}));
    localStorage.removeItem('ats_api_key');
    setAccount(result.user || {});
    setAccessToken(result.token);
    setConnectionStatus('connected');
    setIsAuthError(false);
  };

  const handleSignup = async (username, email, password) => {
    const cleanUrl = apiUrl.replace(/\/$/, '');
    const response = await fetch(`${cleanUrl}/api/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, email, password })
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || !result.success) throw new Error(result.message || 'Signup failed');
    localStorage.setItem('ats_access_token', result.token);
    localStorage.setItem('ats_user', JSON.stringify(result.user || {}));
    setAccount(result.user || {});
    setAccessToken(result.token);
    setConnectionStatus('connected');
    setIsAuthError(false);
  };

  // Fetch statistics
  const fetchStats = useCallback(async () => {
    if (connectionStatus !== 'connected') return;
    const cleanUrl = apiUrl.replace(/\/$/, '');
    
    try {
      const headers = getAuthHeaders();
      
      // Run parallel lightweight requests to get pagination counts
      const [totalRes, pdfRes, docRes, docxRes] = await Promise.all([
        fetch(`${cleanUrl}/api/resumes?limit=1`, { headers }),
        fetch(`${cleanUrl}/api/resumes?limit=1&type=pdf`, { headers }),
        fetch(`${cleanUrl}/api/resumes?limit=1&type=doc`, { headers }),
        fetch(`${cleanUrl}/api/resumes?limit=1&type=docx`, { headers })
      ]);
      
      if (totalRes.status === 401 || totalRes.status === 403) {
        handleLogout(true);
        return;
      }
      
      const totalData = totalRes.ok ? await totalRes.json() : null;
      const pdfData = pdfRes.ok ? await pdfRes.json() : null;
      const docData = docRes.ok ? await docRes.json() : null;
      const docxData = docxRes.ok ? await docxRes.json() : null;
      
      setStats({
        total: totalData?.pagination?.total || 0,
        pdf: pdfData?.pagination?.total || 0,
        doc: docData?.pagination?.total || 0,
        docx: docxData?.pagination?.total || 0
      });
    } catch (err) {
      console.error('Failed to load stats:', err);
    }
  }, [apiUrl, connectionStatus, getAuthHeaders, handleLogout]);

  const hasActiveFilter = Boolean(
    showAll ||
    search.trim() ||
    type ||
    locationFilter.trim() ||
    educationFilter ||
    minYearsFilter ||
    skillsFilter.trim() ||
    dateFilter ||
    sourceFilter ||
    jobQuery.trim() ||
    isRanked
  );

  // Fetch resumes list
  const fetchResumes = useCallback(async () => {
    if (connectionStatus !== 'connected') return;
    
    // Do not fetch or display resumes until a filter is applied
    if (!hasActiveFilter) {
      setResumes([]);
      setIsLoading(false);
      setIsRanking(false);
      return;
    }

    setIsLoading(true);
    setDataError('');
    const cleanUrl = apiUrl.replace(/\/$/, '');

    // Combine all inputs into effective query when ranking
    const combinedQuery = [
      jobQuery.trim(),
      search.trim(),
      skillsFilter.trim() && `Required skills: ${skillsFilter.trim()}`,
      minYearsFilter && `${minYearsFilter}+ years experience`,
      locationFilter.trim() && `Location: ${locationFilter.trim()}`,
      educationFilter && `${educationFilter} degree`,
    ].filter(Boolean).join('. ');
    
    try {
      setIsRanking(isRanked);
      const queryParams = { page, limit };
      if (type) queryParams.type = type;
      if (sourceFilter) queryParams.source = sourceFilter;

      const response = isRanked
        ? await fetch(`${cleanUrl}/api/resumes/match`, {
            method: 'POST',
            headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
            body: JSON.stringify({ query: combinedQuery || jobQuery || search, type, source: sourceFilter })
          })
        : await fetch(`${cleanUrl}/api/resumes?${new URLSearchParams(queryParams).toString()}`, {
            headers: getAuthHeaders()
          });
      
      const resData = await response.json().catch(() => ({}));
      
      if (!response.ok || !resData?.success) {
        if (response.status === 401 || response.status === 403) {
          handleLogout(true);
          return;
        }
        if (response.status === 400 || resData?.message?.includes('required')) {
          setResumes([]);
          setPagination({ page: 1, limit: 20, total: 0, totalPages: 0, hasNextPage: false, hasPreviousPage: false });
          return;
        }
        throw new Error(resData?.message || `Failed to fetch resumes. Status: ${response.status}`);
      }
      
      setResumes(resData.data || []);
      setPagination(resData.pagination || { page: 1, limit: 20, total: 0, totalPages: 0, hasNextPage: false, hasPreviousPage: false });
      setQueryDetails(isRanked ? resData.query : null);
      setSearchDetails(!isRanked ? resData.query : null);
    } catch (err) {
      console.error('Fetch resumes error:', err);
      setDataError(err.message || 'Unable to load resumes.');
    } finally {
      setIsLoading(false);
      setIsRanking(false);
    }
  }, [apiUrl, page, limit, search, type, locationFilter, educationFilter, minYearsFilter, skillsFilter, sourceFilter, hasActiveFilter, connectionStatus, isRanked, jobQuery, getAuthHeaders, handleLogout]);

  // Only trigger API fetch when explicitly requested or filters change
  useEffect(() => {
    if (connectionStatus === 'connected' && hasActiveFilter) {
      fetchResumes();
    } else if (connectionStatus === 'connected' && !hasActiveFilter) {
      setResumes([]);
      setIsLoading(false);
      setIsRanking(false);
    }
  }, [connectionStatus, page, limit, rankTrigger, hasActiveFilter, fetchResumes]);

  useEffect(() => {
    if (connectionStatus === 'connected') fetchStats();
  }, [connectionStatus, fetchStats]);

  // Download logic (uses fetch with headers to authorize securely)
  const handleDownload = async (filename) => {
    setDownloadingId(filename);
    const cleanUrl = apiUrl.replace(/\/$/, '');
    
    try {
      const response = await fetch(`${cleanUrl}/api/resumes/${encodeURIComponent(filename)}/download`, {
        method: 'GET',
        headers: getAuthHeaders()
      });
      
      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          handleLogout(true);
          return;
        }
        const errorData = await response.json().catch(() => ({ message: 'Failed to download file' }));
        throw new Error(errorData.message || 'Download authorization failed');
      }
      
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(blobUrl);
    } catch (err) {
      console.error('Download error:', err);
      alert(`Download failed: ${err.message}`);
    } finally {
      setDownloadingId(null);
    }
  };

  const handlePreview = async (filename) => {
    try {
      const cleanUrl = apiUrl.replace(/\/$/, '');
      const response = await fetch(`${cleanUrl}/api/resumes/${encodeURIComponent(filename)}/download?preview=true`, {
        method: 'GET',
        headers: getAuthHeaders(),
      });

      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          handleLogout(true);
          return;
        }
        const errorData = await response.json().catch(() => ({ message: 'Failed to preview file' }));
        throw new Error(errorData.message || 'Preview unavailable');
      }

      const contentType = response.headers.get('content-type') || (filename.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'application/octet-stream');
      const blob = await response.blob();
      const typedBlob = new Blob([blob], { type: contentType });
      const blobUrl = window.URL.createObjectURL(typedBlob);
      window.open(blobUrl, '_blank');
    } catch (err) {
      console.error('Preview error:', err);
      alert(`Preview failed: ${err.message}`);
    }
  };

  const handleUploadSuccess = (uploadedResume) => {
    setSourceFilter('manual');
    fetchStats();
    if (uploadedResume) {
      setSelectedResume(uploadedResume);
    }
  };

  const handleIndexResumes = async (force = false) => {
    if (connectionStatus !== 'connected') return;
    if (force) {
      const confirmation = await Swal.fire({
        title: 'Reindex all resumes?',
        text: 'This may take some time.',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Reindex all',
        cancelButtonText: 'Cancel',
        confirmButtonColor: '#7c3aed',
        cancelButtonColor: '#64748b',
        reverseButtons: true,
        focusCancel: true
      });
      if (!confirmation.isConfirmed) return;
    }
    setIsIndexing(true);
    setIndexMessage(force ? 'Reindexing every resume with the latest parser...' : 'Syncing new, changed, and outdated resumes...');
    const cleanUrl = apiUrl.replace(/\/$/, '');
    try {
      const response = await fetch(`${cleanUrl}/api/resumes/index/rebuild`, {
        method: 'POST',
        headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
        body: JSON.stringify(force ? { force: true } : {})
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          handleLogout(true);
          return;
        }
        throw new Error(result.message || `Indexing failed (${response.status})`);
      }
      if (!result.success) throw new Error(result.message || `Indexing failed (${response.status})`);
      setIndexMessage(`Index complete: ${result.indexed || 0} parsed, ${result.skipped || 0} unchanged, ${result.failed || 0} failed.`);
      await Promise.all([fetchResumes(), fetchStats()]);
    } catch (err) {
      setIndexMessage(`Indexing failed: ${err.message}`);
    } finally {
      setIsIndexing(false);
    }
  };

  const canRank = Boolean(jobQuery.trim() || locationFilter.trim() || educationFilter || minYearsFilter || skillsFilter.trim() || search.trim() || sourceFilter);
  const handleRank = () => {
    setPage(1);
    setIsRanked(true);
    setRankTrigger((prev) => prev + 1);
  };

  // Copy filename to clipboard
  const handleCopyName = (name) => {
    navigator.clipboard.writeText(name);
    setCopiedId(name);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const filteredResumes = useMemo(() => {
    let result = resumes;
    if (sourceFilter === 'manual') {
      result = result.filter((r) => Boolean(r.isManualUpload || r.source === 'manual'));
    } else if (sourceFilter === 'server') {
      result = result.filter((r) => !r.isManualUpload && r.source !== 'manual');
    }

    if (!dateFilter) return result;

    const [year, month, day] = dateFilter.split('-').map(Number);

    return result.filter((resume) => {
      if (!resume.modifiedAt) return false;
      const itemDate = new Date(resume.modifiedAt);
      if (isNaN(itemDate.getTime())) return false;

      return (
        itemDate.getFullYear() === year &&
        itemDate.getMonth() + 1 === month &&
        itemDate.getDate() === day
      );
    });
  }, [resumes, dateFilter, sourceFilter]);



  if (!accessToken || isAuthError) {
    return (
      <div data-theme={isLightMode ? 'light' : 'dark'} className="min-h-screen bg-slate-950 text-slate-100 font-sans relative overflow-hidden flex flex-col">
        <LoginForm
          onLogin={handleLogin}
          onSignup={handleSignup}
          isLightMode={isLightMode}
          onToggleTheme={() => setIsLightMode((value) => !value)}
        />
      </div>
    );
  }

  return (
    <div data-theme={isLightMode ? 'light' : 'dark'} className="min-h-screen bg-slate-950 text-slate-100 font-sans relative overflow-hidden flex flex-col">
      {/* Premium background decorative blur blobs */}
      <div className="absolute top-[-10%] left-[-10%] w-[50vw] h-[50vw] bg-purple-600/10 rounded-full blur-[120px] pointer-events-none animate-pulse"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[50vw] h-[50vw] bg-indigo-600/10 rounded-full blur-[120px] pointer-events-none animate-pulse duration-[8s]"></div>

      {/* TOP HEADER */}
      <Header
        connectionStatus={connectionStatus}
        onLogout={handleLogout}
        isLightMode={isLightMode}
        onToggleTheme={() => setIsLightMode((value) => !value)}
        activeView={activeView}
        onOpenProfile={() => setActiveView('profile')}
      />

      {activeView === 'profile' ? <ProfilePage user={sessionUser} onBack={() => setActiveView('dashboard')} /> : <>
      {/* MAIN CONTAINER */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 z-10 flex flex-col">
        {/* CONNECTION OVERLAY FOR NEW USERS */}
        {connectionStatus === 'failed' && resumes.length === 0 && (
          <div className="my-auto max-w-lg mx-auto bg-slate-900/80 border border-slate-800 rounded-2xl p-8 backdrop-blur-xl shadow-2xl text-center flex flex-col items-center">
            <div className="h-16 w-16 rounded-2xl bg-rose-500/10 text-rose-400 flex items-center justify-center mb-6 border border-rose-500/20">
              <AlertTriangle className="h-8 w-8" />
            </div>
            <h2 className="text-2xl font-bold text-white mb-2">Resumes are temporarily unavailable</h2>
            <p className="text-slate-400 text-sm mb-6 leading-relaxed">
              We couldn't load the resume data right now. Please try again in a moment.
            </p>
            <p className="text-xs text-slate-500">If the problem continues, please contact your administrator.</p>
          </div>
        )}

        {/* REGULAR APP CONTENT */}
        {(connectionStatus === 'connected' || resumes.length > 0) && (
          <>
            {/* STATS CARDS */}
            <StatsCards stats={stats} />

            {/* CONTROLS TOOLBAR */}
            <Toolbar
              search={search}
              setSearch={setSearch}
              type={type}
              setType={setType}
              locationFilter={locationFilter}
              setLocationFilter={setLocationFilter}
              educationFilter={educationFilter}
              setEducationFilter={setEducationFilter}
              minYearsFilter={minYearsFilter}
              setMinYearsFilter={setMinYearsFilter}
              skillsFilter={skillsFilter}
              setSkillsFilter={setSkillsFilter}
              dateFilter={dateFilter}
              setDateFilter={setDateFilter}
              sourceFilter={sourceFilter}
              setSourceFilter={setSourceFilter}
              showAll={showAll}
              setShowAll={setShowAll}
              jobQuery={jobQuery}
              setJobQuery={setJobQuery}
              isRanked={isRanked}
              queryDetails={queryDetails}
              isRanking={isRanking}
              onRank={handleRank}
              canRank={canRank}
              onClearRank={() => { setJobQuery(''); setIsRanked(false); setShowAll(false); setPage(1); setRankTrigger((prev) => prev + 1); }}
              onIndex={handleIndexResumes}
              onForceIndex={() => handleIndexResumes(true)}
              isIndexing={isIndexing}
              indexMessage={indexMessage}
              limit={limit}
              setLimit={setLimit}
              viewMode={viewMode}
              setViewMode={setViewMode}
              setPage={setPage}
              onRefresh={() => {
                fetchResumes();
                fetchStats();
              }}
              onOpenUpload={() => setIsUploadModalOpen(true)}
              isLoading={isLoading}
            />

            {/* ACTIVE FILTERS REMINDER */}
            <ActiveFilters
              debouncedSearch={search}
              setSearch={setSearch}
              type={type}
              setType={setType}
              dateFilter={dateFilter}
              setDateFilter={setDateFilter}
              sourceFilter={sourceFilter}
              setSourceFilter={setSourceFilter}
            />

            {searchDetails?.mode === 'exact' && (
              <div className={`mb-6 rounded-xl border px-4 py-3 text-sm ${searchDetails.found
                ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-200'
                : 'border-amber-500/20 bg-amber-500/10 text-amber-200'}`}>
                {searchDetails.found
                  ? `Exact ${searchDetails.type} match found. Showing the unique resume.`
                  : `No resume found for this ${searchDetails.type}.`}
              </div>
            )}

            {/* RESUMES CONTAINER */}
            <div className="flex-1 flex flex-col justify-between">
              {isLoading ? (
                <SkeletonLoader viewMode={viewMode} />
              ) : dataError ? (
                <div className="my-auto text-center py-16 bg-rose-50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/50 rounded-2xl p-8 max-w-lg mx-auto shadow-sm">
                  <div className="h-12 w-12 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto mb-4"><AlertTriangle className="h-5 w-5" /></div>
                  <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Could not load resumes</h3>
                  <p className="text-rose-700 dark:text-rose-200/80 text-sm mt-2 leading-relaxed">{dataError}</p>
                  <button onClick={fetchResumes} className="mt-4 px-4 py-2 bg-white dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 hover:bg-rose-50 dark:hover:bg-rose-500/20 text-rose-700 dark:text-rose-100 text-xs font-semibold rounded-lg shadow-sm transition cursor-pointer">Retry</button>
                </div>
              ) : !hasActiveFilter ? (
                <EmptyState
                  isInitialPrompt={true}
                  onQuickFilter={(filterType, value) => {
                    if (filterType === 'type') {
                      setType(value);
                      setShowAll(false);
                    } else if (filterType === 'source') {
                      setSourceFilter(value);
                      setShowAll(false);
                    } else if (filterType === 'all') {
                      setShowAll(true);
                      setType('');
                    }
                    setPage(1);
                  }}
                />
              ) : filteredResumes.length === 0 ? (
                <EmptyState
                  debouncedSearch={search}
                  type={type}
                  dateFilter={dateFilter}
                  sourceFilter={sourceFilter}
                  setSearch={setSearch}
                  setType={setType}
                  setDateFilter={setDateFilter}
                  setSourceFilter={setSourceFilter}
                  isRanked={isRanked}
                  hasQuery={Boolean(jobQuery.trim())}
                />
              ) : viewMode === 'grid' ? (
                <ResumeGrid
                  resumes={filteredResumes}
                  setSelectedResume={setSelectedResume}
                  copiedId={copiedId}
                  downloadingId={downloadingId}
                  handleCopyName={handleCopyName}
                  handleDownload={handleDownload}
                  isRanked={isRanked}
                />
              ) : (
                <ResumeList
                  resumes={filteredResumes}
                  setSelectedResume={setSelectedResume}
                  copiedId={copiedId}
                  downloadingId={downloadingId}
                  handleCopyName={handleCopyName}
                  handleDownload={handleDownload}
                  isRanked={isRanked}
                />
              )}

              {/* PAGINATION PANEL */}
              {hasActiveFilter && !isRanked && filteredResumes.length > 0 && (
                <Pagination
                  pagination={pagination}
                  page={page}
                  setPage={setPage}
                  limit={limit}
                  resumesCount={filteredResumes.length}
                />
              )}
            </div>
          </>
        )}
      </main>
      </>}

      {/* DETAIL VIEW / PREVIEW MODAL */}
      {selectedResume && (
        <ResumeDetailModal
          selectedResume={selectedResume}
          onClose={() => setSelectedResume(null)}
          copiedId={copiedId}
          handleCopyName={handleCopyName}
          handleDownload={handleDownload}
          handlePreview={handlePreview}
        />
      )}

      {/* UPLOAD RESUME MODAL */}
      {isUploadModalOpen && (
        <ResumeUploadModal
          onClose={() => setIsUploadModalOpen(false)}
          onUploadSuccess={handleUploadSuccess}
          apiUrl={apiUrl}
          getAuthHeaders={getAuthHeaders}
        />
      )}
    </div>
  );
}

export default App;
