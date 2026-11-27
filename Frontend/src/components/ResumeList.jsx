import { FileText, Check, Copy, RefreshCw, Download } from 'lucide-react';
import { formatBytes, formatDateTime } from '../utils/formatters';

export default function ResumeList({
  resumes,
  setSelectedResume,
  copiedId,
  downloadingId,
  handleCopyName,
  handleDownload,
  isRanked
}) {
  return (
    <section className="border border-slate-800/80 bg-slate-900/20 backdrop-blur-sm rounded-2xl overflow-hidden mb-8">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-800 bg-slate-950/40">
              <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Document Name</th>
              {isRanked && <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider w-28">Match</th>}
              <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider w-32">Format</th>
              <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider w-36">Size</th>
              <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider w-52">Last Modified</th>
              <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider w-36 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {resumes.map((resume) => {
              const isPdf = resume.extension === 'pdf';
              const isDocx = resume.extension === 'docx';
              
              return (
                <tr
                  key={resume.id}
                  onClick={() => setSelectedResume(resume)}
                  className="resume-row border-b border-slate-800/40 last:border-b-0 hover:bg-slate-900/40 transition-colors cursor-pointer group"
                >
                  <td className="px-6 py-4.5">
                    <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-lg border ${
                        isPdf 
                          ? 'bg-rose-500/10 text-rose-400 border-rose-500/20' 
                          : isDocx 
                          ? 'bg-blue-500/10 text-blue-400 border-blue-500/20'
                          : 'bg-teal-500/10 text-teal-400 border-teal-500/20'
                      }`}>
                        <FileText className="h-4.5 w-4.5" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-slate-100 group-hover:text-purple-400 transition-colors block truncate max-w-xs sm:max-w-md">
                            {resume.name}
                          </span>
                          {resume.isManualUpload && (
                            <span
                              className="text-[9px] font-bold uppercase px-2 py-0.5 rounded-full border bg-purple-500/10 text-purple-400 border-purple-500/20 shrink-0"
                              title="Uploaded manually by recruiter to database"
                            >
                              Manual
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </td>
                  {isRanked && <td className="px-6 py-4.5"><span className={`text-sm font-bold ${resume.matchScore >= 70 ? 'text-emerald-400' : resume.matchScore >= 40 ? 'text-amber-400' : 'text-slate-400'}`}>{resume.matchScore ?? 0}%</span></td>}
                  <td className="px-6 py-4.5">
                    <span className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full border ${
                      isPdf 
                        ? 'bg-rose-500/10 text-rose-400 border-rose-500/20' 
                        : isDocx 
                        ? 'bg-blue-500/10 text-blue-400 border-blue-500/20'
                        : 'bg-teal-500/10 text-teal-400 border-teal-500/20'
                    }`}>
                      {resume.extension}
                    </span>
                  </td>
                  <td className="px-6 py-4.5">
                    <span className="text-xs font-semibold text-slate-300">
                      {formatBytes(resume.size)}
                    </span>
                  </td>
                  <td className="px-6 py-4.5">
                    <span className="text-xs font-medium text-slate-400">
                      {formatDateTime(resume.modifiedAt)}
                    </span>
                  </td>
                  <td className="px-6 py-4.5 text-right" onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        onClick={() => handleCopyName(resume.name)}
                        className="p-2 text-slate-400 hover:text-slate-800 dark:hover:text-white rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-900 transition-all cursor-pointer shadow-sm"
                        title="Copy name to clipboard"
                      >
                        {copiedId === resume.name ? (
                          <Check className="h-3.5 w-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </button>

                      <button
                        onClick={() => handleDownload(resume.name)}
                        disabled={downloadingId === resume.name}
                        className="p-2 text-slate-100 hover:text-white rounded-lg bg-gradient-to-tr from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 shadow-md shadow-purple-500/10 hover:shadow-purple-500/20 transition-all flex items-center justify-center disabled:opacity-50 cursor-pointer"
                        title="Download resume"
                      >
                        {downloadingId === resume.name ? (
                          <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Download className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
