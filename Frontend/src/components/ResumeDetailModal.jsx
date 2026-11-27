import { X, FileText, Check, Copy, Download, UploadCloud, Eye } from 'lucide-react';
import { formatBytes, formatDateTime } from '../utils/formatters';

export default function ResumeDetailModal({
  selectedResume,
  onClose,
  copiedId,
  handleCopyName,
  handleDownload,
  handlePreview,
}) {
  if (!selectedResume) return null;

  const candidateName = selectedResume.name
    .replace(/\.[^/.]+$/, "")
    .replace(/_/g, " ")
    .replace(/-/g, " ");

  const isPdf = selectedResume.extension === 'pdf';
  const isDocx = selectedResume.extension === 'docx';

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-md"
      onClick={onClose}
    >
      <div 
        className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl p-6 shadow-2xl relative flex flex-col max-h-[85vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/80 rounded-xl transition-all cursor-pointer"
          aria-label="Close resume details"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Title */}
        <div className="flex items-start gap-4 pr-10 pb-4 border-b border-slate-800">
          <div className={`p-3 rounded-2xl border ${
            isPdf 
              ? 'bg-rose-500/10 text-rose-400 border-rose-500/20' 
              : isDocx 
              ? 'bg-blue-500/10 text-blue-400 border-blue-500/20'
              : 'bg-teal-500/10 text-teal-400 border-teal-500/20'
          }`}>
            <FileText className="h-6 w-6" />
          </div>
          <div className="min-w-0">
            <h3 className="text-lg font-bold text-white leading-snug break-words">
              {selectedResume.name}
            </h3>
            <div className="flex items-center gap-2 mt-1.5 flex-wrap">
              <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-indigo-500"></span>
                Luminoid ATS Document
              </span>
              {selectedResume.isManualUpload && (
                <span className="text-[10px] font-bold uppercase bg-purple-500/10 border border-purple-500/20 text-purple-400 px-2 py-0.5 rounded-md inline-flex items-center gap-1">
                  <UploadCloud className="h-3 w-3" /> Manual Upload
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Info Grid */}
        <div className="py-6 space-y-5 overflow-y-auto flex-1">
          <div className="grid grid-cols-2 gap-4 bg-slate-950 p-4 border border-slate-800 rounded-xl">
            <div>
              <span className="block text-[9px] font-bold text-slate-500 uppercase tracking-wider mb-1">File Format</span>
              <span className="text-xs font-bold text-white uppercase bg-slate-900 border border-slate-800 px-2 py-0.5 rounded-md inline-block">
                {selectedResume.extension} File
              </span>
            </div>
            <div>
              <span className="block text-[9px] font-bold text-slate-500 uppercase tracking-wider mb-1">File Size</span>
              <span className="text-sm font-semibold text-slate-200">
                {formatBytes(selectedResume.size)} <span className="text-slate-500 text-xs font-medium">({selectedResume.size.toLocaleString()} bytes)</span>
              </span>
            </div>
            <div>
              <span className="block text-[9px] font-bold text-slate-500 uppercase tracking-wider mb-1">Last Modified</span>
              <span className="text-xs font-medium text-slate-200">
                {formatDateTime(selectedResume.modifiedAt)}
              </span>
            </div>
            <div>
              <span className="block text-[9px] font-bold text-slate-500 uppercase tracking-wider mb-1">Unique Identifier</span>
              <span className="text-xs font-mono text-slate-400 break-all leading-none block">
                {selectedResume.id}
              </span>
            </div>
          </div>

          {selectedResume.matchScore !== undefined && (
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">Match details</h4>
                <span className="text-sm font-bold text-emerald-400">{selectedResume.matchScore}% match</span>
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div><span className="text-slate-500">Matched terms</span><p className="text-slate-200 mt-1 break-words">{selectedResume.matchDetails?.matchedKeywords?.join(', ') || 'None'}</p></div>
                <div><span className="text-slate-500">Missing terms</span><p className="text-amber-300 mt-1 break-words">{selectedResume.matchDetails?.missingKeywords?.join(', ') || 'None'}</p></div>
                <div><span className="text-slate-500">Required coverage</span><p className="text-slate-200 mt-1">{selectedResume.matchDetails?.required || 0} / {selectedResume.matchDetails?.requiredTotal || 0}</p></div>
                <div><span className="text-slate-500">Experience</span><p className="text-slate-200 mt-1">{selectedResume.matchDetails?.experience ? `${selectedResume.matchDetails.experience} years detected` : 'Not detected'}</p></div>
                <div className="col-span-2"><span className="text-slate-500">Evidence</span><div className="mt-1 space-y-1">{selectedResume.matchDetails?.evidence?.map((item) => <p key={`${item.type}-${item.requirement}`} className="text-slate-300"><span className="text-purple-300">{item.requirement}:</span> {item.evidence || 'No source snippet detected'}</p>)}</div></div>
              </div>
            </div>
          )}

          {selectedResume.profile && (
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3">
              <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">Extracted candidate fields</h4>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div><span className="text-slate-500">Candidate</span><p className="text-slate-200 mt-1">{selectedResume.profile.candidateName || 'Not detected'}</p></div>
                <div><span className="text-slate-500">Email</span><p className="text-slate-200 mt-1 break-all">{selectedResume.profile.contact?.email || 'Not detected'}</p></div>
                <div><span className="text-slate-500">Phone</span><p className="text-slate-200 mt-1">{selectedResume.profile.contact?.phone || 'Not detected'}</p></div>
                <div><span className="text-slate-500">Location</span><p className="text-slate-200 mt-1">{selectedResume.profile.location || 'Not detected'}</p></div>
                <div className="col-span-2"><span className="text-slate-500">Skills</span><p className="text-slate-200 mt-1 break-words">{selectedResume.profile.skills?.join(', ') || 'Not detected'}</p></div>
                <div className="col-span-2"><span className="text-slate-500">Summary</span><p className="text-slate-200 mt-1 break-words">{selectedResume.profile.summary || 'Not detected'}</p></div>
                <div className="col-span-2"><span className="text-slate-500">Employment</span><div className="mt-1 space-y-1">{selectedResume.profile.employment?.length ? selectedResume.profile.employment.slice(0, 5).map((item) => <p key={`${item.role}-${item.company}-${item.dateRange}`} className="text-slate-300">{item.role || 'Role not detected'}{item.company ? ` · ${item.company}` : ''}{item.dateRange ? ` · ${item.dateRange}` : ''}</p>) : <p className="text-slate-300">Not detected</p>}</div></div>
              </div>
            </div>
          )}

          {/* Mock Resume Summary Preview Vibe */}
          <div className="bg-slate-950 border border-slate-800 rounded-xl p-4">
            <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-3">Applicant Overview</h4>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between border-b border-slate-900 py-1.5">
                <span className="text-slate-400">Candidate Name Reference:</span>
                <span className="font-semibold text-slate-200">
                  {candidateName}
                </span>
              </div>
              <div className="flex justify-between border-b border-slate-900 py-1.5">
                <span className="text-slate-400">ATS Import Date:</span>
                <span className="font-semibold text-slate-200">{formatDateTime(selectedResume.modifiedAt)}</span>
              </div>
              <div className="flex justify-between py-1.5">
                <span className="text-slate-400">Download Availability:</span>
                <span className="text-emerald-400 font-semibold flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-ping"></span>
                  Available
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="pt-4 border-t border-slate-800 flex flex-wrap gap-2.5 justify-end bg-slate-900">
          <button
            onClick={() => handleCopyName(selectedResume.name)}
            className="px-4 py-2 border border-slate-800 hover:border-slate-700 bg-slate-950 hover:bg-slate-900 text-xs font-semibold text-slate-300 rounded-xl transition-all flex items-center gap-2 cursor-pointer"
          >
            {copiedId === selectedResume.name ? (
              <>
                <Check className="h-4 w-4 text-emerald-400" />
                Copied!
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                Copy Filename
              </>
            )}
          </button>

          {handlePreview && (
            <button
              onClick={() => handlePreview(selectedResume.name)}
              className="px-4 py-2 border border-purple-500/30 bg-purple-500/10 hover:bg-purple-500/20 text-xs font-semibold text-purple-300 rounded-xl transition-all flex items-center gap-2 cursor-pointer"
              title="Open document preview in browser"
            >
              <Eye className="h-4 w-4 text-purple-400" />
              Preview Document
            </button>
          )}

          <button
            onClick={() => {
              handleDownload(selectedResume.name);
              onClose();
            }}
            className="px-5 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-xs font-semibold text-white rounded-xl shadow-lg shadow-purple-500/10 hover:shadow-purple-500/20 transition-all flex items-center gap-2 cursor-pointer"
          >
            <Download className="h-4 w-4" />
            Download Resume File
          </button>
        </div>
      </div>
    </div>
  );
}
