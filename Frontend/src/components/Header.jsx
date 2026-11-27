import { Database, LogOut, Moon, Sun, UserRound } from 'lucide-react';

export default function Header({ onLogout, isLightMode, onToggleTheme, onOpenProfile, activeView }) {
  return (
    <header className="border-b border-slate-800 bg-slate-900/40 backdrop-blur-md sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-purple-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-purple-500/20">
            <Database className="h-5 w-5 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-white m-0">
              Luminoid <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-indigo-400">ATS</span>
            </h1>
            <p className="text-[10px] text-slate-400 tracking-wider uppercase font-semibold">Resume Hub</p>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <button
            onClick={onOpenProfile}
            className={`p-2 rounded-lg border transition-all cursor-pointer shadow-sm ${activeView === 'profile' ? 'text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-500/10 border-purple-200 dark:border-purple-500/30' : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'}`}
            title="Open profile"
            aria-label="Open profile"
          >
            <UserRound className="h-4 w-4" />
          </button>
          <button
            onClick={onToggleTheme}
            className="p-2 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all cursor-pointer shadow-sm"
            title={isLightMode ? 'Switch to dark mode' : 'Switch to light mode'}
            aria-label={isLightMode ? 'Switch to dark mode' : 'Switch to light mode'}
          >
            {isLightMode ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </button>
          <button
            onClick={onLogout}
            className="p-2 text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-white rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-rose-200 dark:hover:border-slate-700 hover:bg-rose-50 dark:hover:bg-slate-800 transition-all cursor-pointer shadow-sm"
            title="Sign out"
            aria-label="Sign out"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
