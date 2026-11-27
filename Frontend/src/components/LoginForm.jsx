import { useState } from 'react';
import { LockKeyhole, UserRound, Mail, LogIn, UserPlus, LoaderCircle, Eye, EyeOff, Sun, Moon, AlertCircle } from 'lucide-react';

export default function LoginForm({ onLogin, onSignup, isLightMode, onToggleTheme }) {
  const [mode, setMode] = useState('login');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const isSignup = mode === 'signup';

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setIsLoading(true);
    try {
      if (isSignup) await onSignup(username.trim(), email.trim(), password);
      else await onLogin(username.trim(), password);
    } catch (err) {
      setError(err.message || (isSignup ? 'Signup failed' : 'Login failed'));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4 relative">
      {onToggleTheme && (
        <button
          type="button"
          onClick={onToggleTheme}
          className="absolute top-5 right-5 p-2.5 text-slate-400 hover:text-slate-800 dark:hover:text-white rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all shadow-sm cursor-pointer"
          title={isLightMode ? 'Switch to dark mode' : 'Switch to light mode'}
          aria-label={isLightMode ? 'Switch to dark mode' : 'Switch to light mode'}
        >
          {isLightMode ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
        </button>
      )}
      <form onSubmit={submit} className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-8 shadow-2xl">
        <div className="mb-7">
          <h1 className="text-2xl font-bold text-white">Luminoid ATS</h1>
          <p className="text-sm text-slate-400 mt-2">{isSignup ? 'Create your recruiter account.' : 'Sign in to access recruiter tools.'}</p>
        </div>
        {error && (
          <div className="mb-5 rounded-xl border border-rose-200 dark:border-rose-800/50 bg-rose-50 dark:bg-rose-950/40 px-3.5 py-3 text-xs text-rose-700 dark:text-rose-200 flex items-center gap-2.5 shadow-sm">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
            <span className="font-medium leading-relaxed">{error}</span>
          </div>
        )}

        <label className="block text-xs font-semibold text-slate-400 mb-2">Username</label>
        <div className="relative mb-4">
          <UserRound className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
          <input required minLength={3} maxLength={32} value={username} onChange={(e) => setUsername(e.target.value)} className="w-full pl-10 pr-3 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm focus:outline-none focus:border-purple-500" autoComplete="username" />
        </div>

        {isSignup && <>
          <label className="block text-xs font-semibold text-slate-400 mb-2">Email</label>
          <div className="relative mb-4">
            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
            <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full pl-10 pr-3 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm focus:outline-none focus:border-purple-500" autoComplete="email" />
          </div>
        </>}

        <label className="block text-xs font-semibold text-slate-400 mb-2">Password</label>
        <div className="relative mb-6">
          <LockKeyhole className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
          <input required minLength={8} type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} className="w-full pl-10 pr-11 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm focus:outline-none focus:border-purple-500" autoComplete={isSignup ? 'new-password' : 'current-password'} />
          <button type="button" onClick={() => setShowPassword((visible) => !visible)} className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 dark:text-slate-500 dark:hover:text-slate-200 rounded-md transition cursor-pointer" aria-label={showPassword ? 'Hide password' : 'Show password'}>
            {showPassword ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
          </button>
        </div>

        <button disabled={isLoading} className="w-full py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed">
          {isLoading ? <LoaderCircle className="h-4 w-4 animate-spin" /> : isSignup ? <UserPlus className="h-4 w-4" /> : <LogIn className="h-4 w-4" />}
          {isSignup ? 'Create account' : 'Sign in'}
        </button>

        <button type="button" onClick={() => { setMode(isSignup ? 'login' : 'signup'); setError(''); }} className="w-full mt-4 text-sm text-purple-300 hover:text-purple-200 cursor-pointer">
          {isSignup ? 'Already have an account? Sign in' : 'Need an account? Sign up'}
        </button>
      </form>
    </div>
  );
}
