import React from 'react';
import {
  FileText, FlaskConical, ScanLine, Pill, ClipboardList,
  Stethoscope, FolderArchive, ShieldAlert, CheckCircle, Trash2, Eye
} from 'lucide-react';

const CATEGORY_ICONS = {
  Laboratory: FlaskConical,
  Radiology: ScanLine,
  Prescription: Pill,
  'Discharge Summary': ClipboardList,
  Consultation: Stethoscope,
  Other: FolderArchive
};

const CATEGORY_COLORS = {
  Laboratory: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
  Radiology: 'text-purple-400 bg-purple-500/10 border-purple-500/20',
  Prescription: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/20',
  'Discharge Summary': 'text-amber-400 bg-amber-500/10 border-amber-500/20',
  Consultation: 'text-rose-400 bg-rose-500/10 border-rose-500/20',
  Other: 'text-slate-400 bg-slate-500/10 border-slate-500/20'
};

export default function DocumentList({
  documents,
  selectedDocId,
  onSelectDoc,
  onOpenVerify,
  onDeleteDoc,
  categoryFilter
}) {
  return (
    <div className="bg-slate-900/60 p-4 rounded-2xl border border-slate-800 shadow-md">
      <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-800">
        <div className="flex items-center space-x-2">
          <FileText className="w-4 h-4 text-cyan-400" />
          <h3 className="text-sm font-semibold text-white">Segregated Clinical Files</h3>
          <span className="text-xs text-slate-400">({documents.length} files)</span>
        </div>
        {categoryFilter && (
          <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-slate-800 text-slate-300">
            Filter: {categoryFilter}
          </span>
        )}
      </div>

      <div className="space-y-2.5 max-h-[580px] overflow-y-auto pr-1">
        {documents.length > 0 ? (
          documents.map((doc) => {
            const cat = doc.classification?.predicted_category || 'Other';
            const Icon = CATEGORY_ICONS[cat] || FileText;
            const colorClass = CATEGORY_COLORS[cat] || CATEGORY_COLORS.Other;
            const isSelected = selectedDocId === doc.id;
            const needsVerification = doc.verification_status === 'Needs Verification';
            const conf = doc.classification?.confidence_score || 0;

            return (
              <div
                key={doc.id}
                onClick={() => onSelectDoc(doc)}
                className={`p-3 rounded-xl border transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-slate-800/90 border-cyan-500 ring-1 ring-cyan-500/30 shadow-md'
                    : 'bg-slate-950/40 border-slate-800/80 hover:bg-slate-850 hover:border-slate-700'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start space-x-2.5 min-w-0">
                    <div className={`p-2 rounded-lg mt-0.5 ${colorClass}`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-xs font-semibold text-white truncate max-w-[180px] sm:max-w-xs">
                        {doc.filename}
                      </h4>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        {doc.patient_name} • <span className="font-mono text-slate-300">{doc.patient_id}</span>
                      </p>
                    </div>
                  </div>

                  {/* Actions & Verification Status */}
                  <div className="flex flex-col items-end space-y-1">
                    {needsVerification ? (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenVerify(doc);
                        }}
                        className="flex items-center space-x-1 px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30 animate-pulse hover:bg-amber-500/30"
                      >
                        <ShieldAlert className="w-3 h-3" />
                        <span>Verify</span>
                      </button>
                    ) : (
                      <span className="flex items-center space-x-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/10 text-emerald-300 border border-emerald-500/20">
                        <CheckCircle className="w-3 h-3" />
                        <span>Verified</span>
                      </span>
                    )}

                    <span className="text-[10px] font-mono text-slate-400">
                      Conf: {(conf * 100).toFixed(0)}%
                    </span>
                  </div>
                </div>

                <div className="mt-2.5 pt-2 border-t border-slate-800/60 flex items-center justify-between text-[10px] text-slate-400">
                  <span className="truncate max-w-[180px]">
                    {doc.extraction_source || 'PyMuPDF'}
                  </span>
                  <div className="flex items-center space-x-2">
                    <span>{doc.upload_timestamp?.slice(0, 10)}</span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteDoc(doc.id);
                      }}
                      className="text-slate-500 hover:text-rose-400 p-0.5 transition-colors"
                      title="Delete document"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        ) : (
          <div className="py-12 text-center text-slate-500 text-xs">
            No documents matching the current category filter.
          </div>
        )}
      </div>
    </div>
  );
}
