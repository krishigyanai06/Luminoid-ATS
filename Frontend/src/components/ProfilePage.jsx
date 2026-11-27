import { ArrowLeft, ShieldCheck, UserRound } from 'lucide-react';

export default function ProfilePage({ user, onBack }) {
  return (
    <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 z-10">
      <button onClick={onBack} className="mb-6 inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition-colors cursor-pointer" aria-label="Back to dashboard">
        <ArrowLeft className="h-4 w-4" /> Back to dashboard
      </button>
      <section className="bg-slate-900/50 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl">
        <div className="h-32 bg-gradient-to-r from-purple-700/80 to-indigo-700/80" />
        <div className="px-6 sm:px-8 pb-8">
          <div className="-mt-10 mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="h-20 w-20 rounded-2xl bg-slate-950 border-4 border-slate-900 flex items-center justify-center text-purple-300 shadow-xl">
              <UserRound className="h-9 w-9" />
            </div>
            <span className="inline-flex items-center gap-2 self-start sm:self-auto px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs font-semibold">
              <ShieldCheck className="h-4 w-4" /> Authenticated account
            </span>
          </div>
          <h2 className="text-2xl font-bold text-white">{user.username || 'Recruiter'}</h2>
          <p className="text-slate-400 text-sm mt-1">Your account identity and ATS access profile</p>
          <div className="grid sm:grid-cols-2 gap-4 mt-8">
            <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800">
              <p className="text-[10px] uppercase tracking-wider font-bold text-slate-500">Username</p>
              <p className="mt-2 text-sm text-slate-200 break-all">{user.username || 'Not available'}</p>
            </div>
            <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800">
              <p className="text-[10px] uppercase tracking-wider font-bold text-slate-500">Email</p>
              <p className="mt-2 text-sm text-slate-200 break-all">{user.email || 'Not available'}</p>
            </div>
            <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800">
              <p className="text-[10px] uppercase tracking-wider font-bold text-slate-500">Role</p>
              <p className="mt-2 text-sm text-slate-200 capitalize">{user.role || 'Not assigned'}</p>
            </div>
          </div>  
        </div>
      </section>
    </main>
  );
}
