import React from 'react';
import {
  FileText, Users, AlertTriangle, CheckCircle2,
  TrendingUp, Clock, Activity, Eye, Stethoscope, ChevronRight
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';

const CATEGORY_COLORS = {
  Laboratory: '#0d5c4d',
  Radiology: '#7c3aed',
  Prescription: '#0f766e',
  'Discharge Summary': '#d97706',
  Consultation: '#2563eb',
  Other: '#64748b'
};

export default function DoctorDashboard({ currentUser, patients, documents, onNavigate, onInspectDoc }) {
  const myRecentDocs = [...documents]
    .sort((a, b) => new Date(b.upload_timestamp) - new Date(a.upload_timestamp))
    .slice(0, 8);

  const flaggedDocs = documents.filter(d => d.verification_status === 'Needs Verification');

  const catCounts = documents.reduce((acc, d) => {
    const cat = d.classification?.predicted_category || 'Other';
    acc[cat] = (acc[cat] || 0) + 1;
    return acc;
  }, {});
  const chartData = Object.entries(catCounts).map(([name, count]) => ({ name, count }));

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-emerald-50 via-teal-50/60 to-white border border-[#0d5c4d]/20 rounded-3xl p-6 lg:p-8 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#0d5c4d]/10 text-[#0d5c4d] text-xs font-semibold mb-2">
            <Stethoscope className="w-3.5 h-3.5" />
            Hospital Attending Physician Portal
          </div>
          <h2 className="text-2xl lg:text-3xl font-bold text-slate-900 font-serif">
            Welcome, {currentUser?.full_name || 'Dr. Sarah Jenkins, MD, FACP'}
          </h2>
          <p className="text-xs text-slate-600 mt-1">
            Department of {currentUser?.department || 'Internal Medicine & Clinical Diagnostics'} • St. Jude Memorial Hospital
          </p>
        </div>

        <div className="flex gap-4 sm:gap-6 shrink-0 border-t sm:border-t-0 sm:border-l border-emerald-200/80 pt-4 sm:pt-0 sm:pl-8">
          <div>
            <p className="text-2xl font-bold text-slate-900 font-serif">{patients.length}</p>
            <p className="text-xs text-slate-500">Patients</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-[#0d5c4d] font-serif">{documents.length}</p>
            <p className="text-xs text-slate-500">Documents</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-amber-700 font-serif">{flaggedDocs.length}</p>
            <p className="text-xs text-slate-500">Pending Review</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Flagged Clinical Reports Queue */}
        <div className="lg:col-span-6 bg-white border border-slate-200/90 rounded-3xl p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-1">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                <h3 className="text-sm font-bold text-slate-900 font-serif">Priority Flagged Reports Audit</h3>
              </div>
              {flaggedDocs.length > 0 && (
                <span className="text-xs bg-amber-100 text-amber-800 border border-amber-300 px-2.5 py-0.5 rounded-full font-bold">
                  {flaggedDocs.length} flagged
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 mb-4">Documents flagged by Bio_ClinicalBERT confidence guardrails</p>

            <div className="space-y-2.5 max-h-72 overflow-y-auto">
              {flaggedDocs.length === 0 ? (
                <div className="py-12 text-center text-slate-400">
                  <CheckCircle2 className="w-10 h-10 mx-auto mb-2 text-emerald-600 opacity-60" />
                  <p className="text-xs font-semibold text-slate-700">All uploaded clinical records verified.</p>
                </div>
              ) : (
                flaggedDocs.map(doc => (
                  <div
                    key={doc.id}
                    className="p-3.5 bg-amber-50/50 border border-amber-200/80 rounded-2xl flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 truncate">{doc.filename}</p>
                      <p className="text-[11px] text-slate-600 mt-0.5">
                        Patient: <strong>{doc.patient_name}</strong> ({doc.patient_id}) • {doc.classification?.predicted_category}
                      </p>
                    </div>
                    <button
                      onClick={() => onInspectDoc && onInspectDoc(doc)}
                      className="flex items-center gap-1 text-xs font-semibold text-amber-800 bg-white border border-amber-300 px-3 py-1.5 rounded-full transition shadow-2xs shrink-0"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Review</span>
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Category Breakdown Chart */}
        <div className="lg:col-span-6 bg-white border border-slate-200/90 rounded-3xl p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-1">
              <h3 className="text-sm font-bold text-slate-900 font-serif">Clinical Document Distribution</h3>
              <span className="text-xs text-slate-500 font-medium">Categorized Archive</span>
            </div>
            <p className="text-xs text-slate-500 mb-4">Volume of records segregated by department specialty</p>

            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={chartData} margin={{ left: -20, right: 10 }}>
                  <XAxis dataKey="name" tick={{ fontSize: 9, fill: '#64748b' }} tickLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: '#64748b' }} tickLine={false} axisLine={false} />
                  <Tooltip
                    contentStyle={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 8, fontSize: 11 }}
                  />
                  <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                    {chartData.map(entry => (
                      <Cell key={entry.name} fill={CATEGORY_COLORS[entry.name] || '#0d5c4d'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-44 flex items-center justify-center text-slate-400 text-xs">No records available.</div>
            )}
          </div>
        </div>

      </div>

      {/* Recent Medical Document Ingestions */}
      <div className="bg-white border border-slate-200/90 rounded-3xl p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-slate-400" />
            <h3 className="text-sm font-bold text-slate-900 font-serif">Recent Clinical Records Added to Repository</h3>
          </div>
          <button
            onClick={() => onNavigate('search')}
            className="text-xs font-semibold text-[#0d5c4d] hover:underline flex items-center gap-1"
          >
            <span>Patient IAO Workup</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="divide-y divide-slate-100">
          {myRecentDocs.length === 0 ? (
            <p className="text-center py-8 text-slate-400 text-xs">No documents available.</p>
          ) : (
            myRecentDocs.map(doc => {
              const cat = doc.classification?.predicted_category || 'Other';
              return (
                <div key={doc.id} className="py-3 flex items-center justify-between gap-3 hover:bg-slate-50/60 px-2 rounded-xl transition">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: CATEGORY_COLORS[cat] || '#0d5c4d' }} />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 truncate">{doc.filename}</p>
                      <p className="text-[11px] text-slate-500">
                        Patient: {doc.patient_name} (<span className="font-mono text-[#0d5c4d]">{doc.patient_id}</span>) • {cat}
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={() => onInspectDoc && onInspectDoc(doc)}
                    className="flex items-center gap-1 text-xs font-semibold text-[#0d5c4d] bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-3 py-1.5 rounded-full transition shadow-2xs shrink-0"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Inspect</span>
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>

    </div>
  );
}
