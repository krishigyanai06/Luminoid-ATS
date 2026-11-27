import { FileText, Check, Copy, RefreshCw, Download, UploadCloud } from 'lucide-react';
import { formatBytes, formatDateTime } from '../utils/formatters';

export default function ResumeGrid({
  resumes,
  setSelectedResume,
  copiedId,
  downloadingId,
  handleCopyName,
  handleDownload,
  isRanked
}) {
  return (
    <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 mb-8">
      {resumes.map((resume) => {
        const isPdf = resume.extension === 'pdf';
        const isDocx = resume.extension === 'docx';
        
        return (
          <div
            key={resume.id}
            onClick={() => setSelectedResume(resume)}
            className="bg-slate-900/30 backdrop-blur-sm border border-slate-800/80 rounded-2xl p-5 flex flex-col justify-between min-h-[180px] hover:border-purple-500/50 hover:bg-slate-900/60 hover:shadow-[0_0_15px_rgba(168,85,247,0.1)] transition-all duration-300 transform hover:-translate-y-1 group cursor-pointer"
          >
            {/* Header Details */}
            <div className="flex justify-between items-start gap-3">
              {/* File Icon Badge */}
              <div className={`p-2.5 rounded-xl border ${
                isPdf 
                  ? 'bg-rose-500/10 text-rose-400 border-rose-500/20' 
                  : isDocx 
                  ? 'bg-blue-500/10 text-blue-400 border-blue-500/20'
                  : 'bg-teal-500/10 text-teal-400 border-teal-500/20'
              }`}>
                <FileText className="h-5 w-5" />
              </div>
              {/* Extension & Source Badges */}
              <div className="flex items-center gap-1.5 flex-wrap justify-end">
                {resume.isManualUpload && (
                  <span
                    className="text-[10px] font-bold px-2 py-0.5 rounded-full border bg-purple-500/10 text-purple-400 border-purple-500/20 flex items-center gap-1"
                    title="Uploaded manually by recruiter to database"
                  >
                    <UploadCloud className="h-3 w-3" /> Manual
                  </span>
                )}
                <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ${
                  isPdf 
                    ? 'bg-rose-500/10 text-rose-400 border-rose-500/20' 
                    : isDocx 
                    ? 'bg-blue-500/10 text-blue-400 border-blue-500/20'
                    : 'bg-teal-500/10 text-teal-400 border-teal-500/20'
                }`}>
                  {resume.extension}
                </span>
              </div>
            </div>

            {/* Middle Title */}
            <div className="my-4">
              {isRanked && <div className={`text-[11px] font-bold mb-1 ${resume.matchScore >= 70 ? 'text-emerald-400' : resume.matchScore >= 40 ? 'text-amber-400' : 'text-slate-500'}`}>Match score: {resume.matchScore ?? 0}%</div>}
              <h4 
                className="text-sm font-semibold text-slate-100 group-hover:text-purple-400 transition-colors line-clamp-2 break-words"
                title={resume.name}
              >
                {resume.name}
              </h4>
              <span className="text-[11px] text-slate-500 font-medium block mt-1">
                Modified: {formatDateTime(resume.modifiedAt)}
              </span>
            </div>

            {/* Footer Stats & Actions */}
            <div className="flex items-center justify-between pt-3 border-t border-slate-800/40">
              <span className="text-xs font-semibold text-slate-400">
                {formatBytes(resume.size)}
              </span>
              {isRanked && resume.matchedSkills?.length > 0 && <span className="text-[10px] text-slate-500 truncate max-w-[110px]" title={resume.matchedSkills.join(', ')}>{resume.matchedSkills.slice(0, 3).join(', ')}</span>}
              
              {/* Actions */}
              <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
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
            </div>
          </div>
        );
      })}
    </section>
  );
}
