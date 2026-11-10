import React, { useState } from 'react';
import { FlaskConical, AlertCircle, ArrowUp, ArrowDown, Check, Search, Activity } from 'lucide-react';

export default function LaboratoryView({ labData, rawText }) {
  const [search, setSearch] = useState('');
  const parameters = labData?.parameters || [];
  const abnormalCount = labData?.abnormal_count || 0;

  const filtered = parameters.filter((p) =>
    p.test_name?.toLowerCase().includes(search.toLowerCase()) ||
    p.status?.toLowerCase().includes(search.toLowerCase())
  );

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Critical':
        return (
          <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-xs font-bold bg-rose-500/20 text-rose-300 border border-rose-500/40 animate-pulse">
            <AlertCircle className="w-3.5 h-3.5" />
            <span>CRITICAL</span>
          </span>
        );
      case 'High':
        return (
          <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500/20 text-amber-300 border border-amber-500/30">
            <ArrowUp className="w-3.5 h-3.5" />
            <span>High</span>
          </span>
        );
      case 'Low':
        return (
          <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-500/20 text-blue-300 border border-blue-500/30">
            <ArrowDown className="w-3.5 h-3.5" />
            <span>Low</span>
          </span>
        );
      case 'Normal':
      default:
        return (
          <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <Check className="w-3.5 h-3.5" />
            <span>Normal</span>
          </span>
        );
    }
  };

  return (
    <div className="space-y-4">
      {/* Header Info Banner */}
      <div className="bg-slate-900/60 p-4 rounded-xl border border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center space-x-3">
          <div className="w-9 h-9 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
            <FlaskConical className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">Diagnostic Laboratory Analysis</h3>
            <p className="text-xs text-slate-400">
              Deterministic range calculation: {parameters.length} test analytes identified
            </p>
          </div>
        </div>

        {abnormalCount > 0 ? (
          <div className="flex items-center space-x-2 bg-amber-500/10 border border-amber-500/30 text-amber-300 px-3 py-1.5 rounded-lg text-xs font-semibold">
            <AlertCircle className="w-4 h-4 text-amber-400" />
            <span>{abnormalCount} Abnormal Finding(s) Flagged</span>
          </div>
        ) : (
          <div className="flex items-center space-x-2 bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 px-3 py-1.5 rounded-lg text-xs font-semibold">
            <Check className="w-4 h-4 text-emerald-400" />
            <span>All Values Within Normal Physiological Range</span>
          </div>
        )}
      </div>

      {/* Search Input */}
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
        <input
          type="text"
          placeholder="Filter test parameters (e.g. Glucose, Hemoglobin, Creatinine)..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full bg-slate-900/80 border border-slate-800 rounded-lg pl-9 pr-4 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500"
        />
      </div>

      {/* Structured Lab Parameters Table */}
      <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-950/40">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-900/80 border-b border-slate-800 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              <th className="py-3 px-4">Test Name</th>
              <th className="py-3 px-4">Observed Value</th>
              <th className="py-3 px-4">Reference Range</th>
              <th className="py-3 px-4">Status Flag</th>
              <th className="py-3 px-4">Clinical Interpretation</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60 text-xs">
            {filtered.length > 0 ? (
              filtered.map((item, idx) => (
                <tr
                  key={idx}
                  className={`hover:bg-slate-900/40 transition-colors ${
                    item.status === 'Critical'
                      ? 'bg-rose-500/5'
                      : item.status !== 'Normal'
                      ? 'bg-amber-500/5'
                      : ''
                  }`}
                >
                  <td className="py-3 px-4 font-semibold text-white flex items-center space-x-2">
                    <Activity className="w-3.5 h-3.5 text-slate-500" />
                    <span>{item.test_name}</span>
                  </td>
                  <td className="py-3 px-4">
                    <span className="font-mono text-sm font-bold text-slate-100">
                      {item.value}
                    </span>{' '}
                    <span className="text-slate-400 text-[11px]">{item.unit}</span>
                  </td>
                  <td className="py-3 px-4 font-mono text-slate-400">
                    {item.reference_range || `${item.reference_min ?? ''} - ${item.reference_max ?? ''}`}
                  </td>
                  <td className="py-3 px-4">{getStatusBadge(item.status)}</td>
                  <td className="py-3 px-4 text-slate-300 max-w-xs">{item.interpretation}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={5} className="py-8 text-center text-slate-500 text-xs">
                  {parameters.length === 0
                    ? 'No structured laboratory parameters could be parsed. Check raw text.'
                    : 'No matching test parameters found.'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
