import React from 'react';
import { ScanLine, AlertCircle, FileText, CheckCircle2, ShieldAlert } from 'lucide-react';

export default function RadiologyView({ radData }) {
  const modality = radData?.modality || 'Diagnostic Imaging';
  const bodyPart = radData?.body_part || 'Thorax / Chest';
  const findings = radData?.findings || [];
  const impression = radData?.impression || 'No acute diagnostic abnormality identified.';
  const urgency = radData?.urgency_tier || 'Routine';

  return (
    <div className="space-y-4">
      {/* Header Info */}
      <div className="bg-slate-900/60 p-4 rounded-xl border border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center space-x-3">
          <div className="w-9 h-9 rounded-lg bg-purple-500/10 text-purple-400 flex items-center justify-center">
            <ScanLine className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">{modality}</h3>
            <p className="text-xs text-slate-400">
              Target Anatomical Region: <strong className="text-purple-300">{bodyPart}</strong>
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <span
            className={`px-3 py-1 rounded-full text-xs font-semibold border ${
              urgency.includes('Urgent') || urgency.includes('Emergency')
                ? 'bg-rose-500/10 text-rose-300 border-rose-500/30 animate-pulse'
                : 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
            }`}
          >
            Triage: {urgency}
          </span>
        </div>
      </div>

      {/* Impression Card (Crucial Diagnostic Summary) */}
      <div className="bg-purple-950/20 border border-purple-500/30 p-4 rounded-xl">
        <span className="text-xs font-bold text-purple-400 uppercase tracking-wider block mb-1">
          Clinical Diagnostic Impression
        </span>
        <p className="text-sm text-slate-100 font-medium leading-relaxed">
          {impression}
        </p>
      </div>

      {/* Detailed Morphological Findings */}
      <div className="bg-slate-950/40 p-4 rounded-xl border border-slate-800">
        <span className="text-xs font-bold text-slate-300 uppercase tracking-wider block mb-2 flex items-center space-x-1.5">
          <FileText className="w-4 h-4 text-cyan-400" />
          <span>Detailed Radiologist Findings</span>
        </span>

        {findings.length > 0 ? (
          <ul className="space-y-2 text-xs text-slate-300 divide-y divide-slate-800/60">
            {findings.map((item, idx) => (
              <li key={idx} className="pt-2 first:pt-0 flex items-start space-x-2">
                <span className="w-1.5 h-1.5 rounded-full bg-purple-400 mt-1.5 flex-shrink-0"></span>
                <span className="leading-relaxed">{item}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-slate-500 italic">
            Findings parsed as normal or integrated into diagnostic impression.
          </p>
        )}
      </div>
    </div>
  );
}
