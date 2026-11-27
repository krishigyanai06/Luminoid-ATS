import { Database, FileText } from 'lucide-react';

export default function StatsCards({ stats }) {
  const getPercentage = (value, total) => {
    return total ? Math.round((value / total) * 100) : 0;
  };

  return (
    <section className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
      {/* Card 1: Total */}
      <div className="bg-slate-900/40 backdrop-blur-sm border border-slate-800/80 rounded-2xl p-5 hover:border-slate-700/80 hover:bg-slate-900/60 transition-all group">
        <div className="flex justify-between items-start mb-4">
          <div className="p-2.5 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/20">
            <Database className="h-5 w-5" />
          </div>
          <span className="text-[10px] bg-purple-500/10 text-purple-400 border border-purple-500/20 px-2 py-0.5 rounded-full font-bold">100%</span>
        </div>
        <h3 className="text-3xl font-extrabold text-white tracking-tight group-hover:text-purple-400 transition-colors">
          {stats.total}
        </h3>
        <p className="text-slate-400 text-xs mt-1 font-medium">Total Resumes</p>
        <div className="w-full bg-slate-800 h-1 rounded-full mt-3 overflow-hidden">
          <div className="bg-purple-500 h-full rounded-full" style={{ width: '100%' }}></div>
        </div>
      </div>

      {/* Card 2: PDFs */}
      <div className="bg-slate-900/40 backdrop-blur-sm border border-slate-800/80 rounded-2xl p-5 hover:border-slate-700/80 hover:bg-slate-900/60 transition-all group">
        <div className="flex justify-between items-start mb-4">
          <div className="p-2.5 rounded-xl bg-rose-500/10 text-rose-400 border border-rose-500/20">
            <FileText className="h-5 w-5" />
          </div>
          <span className="text-[10px] bg-rose-500/10 text-rose-400 border border-rose-500/20 px-2 py-0.5 rounded-full font-bold">
            {getPercentage(stats.pdf, stats.total)}%
          </span>
        </div>
        <h3 className="text-3xl font-extrabold text-white tracking-tight group-hover:text-rose-400 transition-colors">
          {stats.pdf}
        </h3>
        <p className="text-slate-400 text-xs mt-1 font-medium">PDF Documents</p>
        <div className="w-full bg-slate-800 h-1 rounded-full mt-3 overflow-hidden">
          <div 
            className="bg-rose-500 h-full rounded-full transition-all duration-1000" 
            style={{ width: `${getPercentage(stats.pdf, stats.total)}%` }}
          ></div>
        </div>
      </div>

      {/* Card 3: DOCX */}
      <div className="bg-slate-900/40 backdrop-blur-sm border border-slate-800/80 rounded-2xl p-5 hover:border-slate-700/80 hover:bg-slate-900/60 transition-all group">
        <div className="flex justify-between items-start mb-4">
          <div className="p-2.5 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20">
            <FileText className="h-5 w-5" />
          </div>
          <span className="text-[10px] bg-blue-500/10 text-blue-400 border border-blue-500/20 px-2 py-0.5 rounded-full font-bold">
            {getPercentage(stats.docx, stats.total)}%
          </span>
        </div>
        <h3 className="text-3xl font-extrabold text-white tracking-tight group-hover:text-blue-400 transition-colors">
          {stats.docx}
        </h3>
        <p className="text-slate-400 text-xs mt-1 font-medium">Word Docs (.docx)</p>
        <div className="w-full bg-slate-800 h-1 rounded-full mt-3 overflow-hidden">
          <div 
            className="bg-blue-500 h-full rounded-full transition-all duration-1000" 
            style={{ width: `${getPercentage(stats.docx, stats.total)}%` }}
          ></div>
        </div>
      </div>

      {/* Card 4: DOC */}
      <div className="bg-slate-900/40 backdrop-blur-sm border border-slate-800/80 rounded-2xl p-5 hover:border-slate-700/80 hover:bg-slate-900/60 transition-all group">
        <div className="flex justify-between items-start mb-4">
          <div className="p-2.5 rounded-xl bg-teal-500/10 text-teal-400 border border-teal-500/20">
            <FileText className="h-5 w-5" />
          </div>
          <span className="text-[10px] bg-teal-500/10 text-teal-400 border border-teal-500/20 px-2 py-0.5 rounded-full font-bold">
            {getPercentage(stats.doc, stats.total)}%
          </span>
        </div>
        <h3 className="text-3xl font-extrabold text-white tracking-tight group-hover:text-teal-400 transition-colors">
          {stats.doc}
        </h3>
        <p className="text-slate-400 text-xs mt-1 font-medium">Word Docs (.doc)</p>
        <div className="w-full bg-slate-800 h-1 rounded-full mt-3 overflow-hidden">
          <div 
            className="bg-teal-500 h-full rounded-full transition-all duration-1000" 
            style={{ width: `${getPercentage(stats.doc, stats.total)}%` }}
          ></div>
        </div>
      </div>
    </section>
  );
}
