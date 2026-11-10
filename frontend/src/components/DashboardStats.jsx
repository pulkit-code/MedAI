import React from 'react';
import { Files, AlertTriangle, Users, Layers } from 'lucide-react';

export default function DashboardStats({ stats, onSelectNeedsVerification, activeFilter }) {
  const categoryCounts = stats?.category_counts || {};
  const total = stats?.total_documents || 0;
  const needsVerification = stats?.needs_verification || 0;
  const totalPatients = stats?.total_patients || 0;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
      {/* Total Documents */}
      <div className="bg-slate-850 bg-slate-900/60 p-4 rounded-xl border border-slate-800 flex items-center justify-between shadow-sm">
        <div>
          <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Processed Files</p>
          <p className="text-2xl font-bold text-white mt-1">{total}</p>
          <span className="text-xs text-slate-500">Auto-segregated</span>
        </div>
        <div className="w-12 h-12 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center">
          <Files className="w-6 h-6 text-blue-400" />
        </div>
      </div>

      {/* Target Categories */}
      <div className="bg-slate-850 bg-slate-900/60 p-4 rounded-xl border border-slate-800 flex items-center justify-between shadow-sm">
        <div>
          <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Classified Classes</p>
          <p className="text-2xl font-bold text-white mt-1">{Object.keys(categoryCounts).length} / 6</p>
          <span className="text-xs text-emerald-400">Target Clinical Taxonomy</span>
        </div>
        <div className="w-12 h-12 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center">
          <Layers className="w-6 h-6 text-purple-400" />
        </div>
      </div>

      {/* Needs Verification Guardrail */}
      <div
        onClick={onSelectNeedsVerification}
        className={`bg-slate-850 bg-slate-900/60 p-4 rounded-xl border transition-all cursor-pointer flex items-center justify-between shadow-sm ${
          activeFilter === 'Needs Verification'
            ? 'border-amber-500 ring-2 ring-amber-500/20'
            : 'border-slate-800 hover:border-amber-500/40'
        }`}
      >
        <div>
          <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Needs Verification</p>
          <p className="text-2xl font-bold text-amber-400 mt-1">{needsVerification}</p>
          <span className="text-xs text-amber-400/80">
            {needsVerification > 0 ? 'Click to Review' : 'Guardrail Active'}
          </span>
        </div>
        <div className="w-12 h-12 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center">
          <AlertTriangle className="w-6 h-6 text-amber-400" />
        </div>
      </div>

      {/* Total Patients */}
      <div className="bg-slate-850 bg-slate-900/60 p-4 rounded-xl border border-slate-800 flex items-center justify-between shadow-sm">
        <div>
          <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Tracked Patients</p>
          <p className="text-2xl font-bold text-white mt-1">{totalPatients}</p>
          <span className="text-xs text-cyan-400">Historical Lab Tracking</span>
        </div>
        <div className="w-12 h-12 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center">
          <Users className="w-6 h-6 text-cyan-400" />
        </div>
      </div>
    </div>
  );
}
