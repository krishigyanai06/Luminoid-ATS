import { useState } from 'react';
import { Settings, X, Globe, AlertTriangle, CheckCircle2, RefreshCw } from 'lucide-react';

export default function SettingsModal({
  apiUrl,
  connectionStatus,
  connectionError,
  validateConnection,
  onSave,
  onClose,
  hasResumes
}) {
  const [inputApiUrl, setInputApiUrl] = useState(apiUrl);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(inputApiUrl);
  };

  const handleVerify = () => {
    validateConnection(inputApiUrl.trim());
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md p-6 shadow-2xl relative">
        <button
          onClick={() => {
            if (connectionStatus === 'connected' || hasResumes) {
              onClose();
            } else {
              alert('Please connect to a valid API server to proceed.');
            }
          }}
          className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/80 rounded-xl transition-all cursor-pointer"
          aria-label="Close API settings"
        >
          <X className="h-4 w-4" />
        </button>

        <h3 className="text-lg font-bold text-white mb-2 flex items-center gap-2">
          <Settings className="h-5 w-5 text-purple-400" />
          API Settings Configuration
        </h3>
        <p className="text-xs text-slate-400 mb-6">
          Enter your deployed backend endpoint URL. Your JWT login session authenticates all requests.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* API URL */}
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 flex items-center gap-1">
              <Globe className="h-3 w-3" />
              API Endpoint Base URL
            </label>
            <input
              type="url"
              required
              placeholder="https://luminoid-api.example.com"
              value={inputApiUrl}
              onChange={(e) => setInputApiUrl(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-slate-200 focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 text-sm font-medium transition-all"
            />
          </div>

          {/* Validation Status Message */}
          {connectionStatus === 'failed' && connectionError && (
            <div className="bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 text-rose-700 dark:text-rose-300 text-xs px-3.5 py-2.5 rounded-xl flex items-start gap-2 shadow-sm">
              <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400 mt-0.5" />
              <span className="leading-normal break-words">{connectionError}</span>
            </div>
          )}
          {connectionStatus === 'connected' && (
            <div className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/50 text-emerald-700 dark:text-emerald-300 text-xs px-3.5 py-2.5 rounded-xl flex items-center gap-2 shadow-sm">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <span>Connection successful! Click Save to apply.</span>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={handleVerify}
              disabled={connectionStatus === 'checking'}
              className="flex-1 px-4 py-2.5 border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-slate-950 hover:bg-slate-50 dark:hover:bg-slate-900 text-slate-700 dark:text-slate-200 font-semibold text-xs rounded-xl transition-all disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer shadow-sm"
            >
              {connectionStatus === 'checking' ? (
                <>
                  <RefreshCw className="h-3 w-3 animate-spin text-purple-400" />
                  Verifying...
                </>
              ) : (
                'Verify Connection'
              )}
            </button>
            
            <button
              type="submit"
              disabled={connectionStatus === 'checking'}
              className="flex-grow px-5 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 font-semibold text-xs text-white rounded-xl shadow-lg shadow-purple-500/10 hover:shadow-purple-500/20 transition-all disabled:opacity-50 cursor-pointer"
            >
              Save Settings
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
