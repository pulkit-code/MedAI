import React from 'react';
import {
  FileText, Users, AlertTriangle, CheckCircle2,
  Upload, TrendingUp, Activity, Clock, ChevronRight, Eye, Sparkles, Stethoscope
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import PipelineHeroSection from '../common/PipelineHeroSection';

const CATEGORY_COLORS = {
  Laboratory: '#0d5c4d',
  Radiology: '#7c3aed',
  Prescription: '#0f766e',
  'Discharge Summary': '#d97706',
  Consultation: '#2563eb',
  Other: '#64748b',
};

const StatCard = ({ icon: Icon, label, value, sub, colorClass, onClick }) => (
  <div
    onClick={onClick}
    className={`bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs transition hover:shadow-md ${
      onClick ? 'cursor-pointer hover:border-slate-300' : ''
    }`}
  >
    <div className="flex items-start justify-between mb-3">
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${colorClass}`}>
        <Icon className="w-5 h-5" />
      </div>
      {onClick && <ChevronRight className="w-4 h-4 text-slate-400" />}
    </div>
    <p className="text-2xl font-bold text-slate-900 font-serif">{value ?? '—'}</p>
    <p className="text-xs font-semibold text-slate-600 mt-0.5">{label}</p>
    {sub && <p className="text-[11px] text-slate-400 mt-1">{sub}</p>}
  </div>
);

export default function AdminDashboard({ stats, documents, patients, loading, onNavigate, onRefresh, onInspectDoc }) {
  const categoryCounts = stats?.category_counts || {};
  const chartData = Object.entries(categoryCounts).map(([name, count]) => ({ name, count }));
  const needsVerification = documents.filter(d => d.verification_status === 'Needs Verification');
  const recentDocs = [...documents].sort((a, b) => new Date(b.upload_timestamp) - new Date(a.upload_timestamp)).slice(0, 6);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Activity className="w-8 h-8 text-[#0d5c4d] animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      
      {/* Visual Reference Pipeline Demo Hero Card */}
      <PipelineHeroSection
        onUploadClick={() => onNavigate('upload')}
        onSummaryClick={() => onNavigate('board')}
      />

      {/* Telemetry Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={FileText}
          label="Total Clinical Documents"
          value={stats?.total_documents || documents.length}
          sub="Segregated into patient folders"
          colorClass="bg-[#e8f5f1] text-[#0d5c4d]"
          onClick={() => onNavigate('board')}
        />
        <StatCard
          icon={Users}
          label="Registered Hospital Patients"
          value={stats?.total_patients || patients.length}
          sub="Foreign-key linked UHID profiles"
          colorClass="bg-blue-50 text-blue-700"
          onClick={() => onNavigate('patients')}
        />
        <StatCard
          icon={AlertTriangle}
          label="Needs Verification"
          value={stats?.needs_verification || needsVerification.length}
          sub="Human-in-the-loop audit queue"
          colorClass="bg-amber-50 text-amber-700"
          onClick={() => onNavigate('board')}
        />
        <StatCard
          icon={Stethoscope}
          label="Medical Staff & Doctors"
          value="3 Active"
          sub="Authorized clinical practitioners"
          colorClass="bg-purple-50 text-purple-700"
          onClick={() => onNavigate('doctors')}
        />
      </div>

      {/* 2 Column Layout: Category Distribution Chart & Recent Ingested Documents */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left: Category Distribution Chart */}
        <div className="lg:col-span-5 bg-white border border-slate-200/90 rounded-3xl p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-1">
              <h3 className="text-sm font-bold text-slate-900 font-serif">Category Segregation Breakdown</h3>
              <span className="text-[11px] font-semibold text-[#0d5c4d] bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                Bio_ClinicalBERT
              </span>
            </div>
            <p className="text-xs text-slate-500 mb-6">Automated document routing by clinical specialty</p>

            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={chartData} margin={{ left: -20, right: 10, top: 10 }}>
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#64748b' }} tickLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: '#64748b' }} tickLine={false} axisLine={false} />
                  <Tooltip
                    contentStyle={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 10, fontSize: 12, boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                    cursor={{ fill: 'rgba(13, 92, 77, 0.05)' }}
                  />
                  <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                    {chartData.map((entry) => (
                      <Cell key={entry.name} fill={CATEGORY_COLORS[entry.name] || '#0d5c4d'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-48 flex items-center justify-center text-slate-400 text-xs">
                No documents uploaded yet.
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-slate-100 flex flex-wrap gap-2 text-[11px] text-slate-600">
            {Object.entries(categoryCounts).map(([cat, count]) => (
              <span key={cat} className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200">
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: CATEGORY_COLORS[cat] || '#0d5c4d' }} />
                <span>{cat}: <strong>{count}</strong></span>
              </span>
            ))}
          </div>
        </div>

        {/* Right: Recent Documents with Inspect (Image + Text) */}
        <div className="lg:col-span-7 bg-white border border-slate-200/90 rounded-3xl p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-1">
              <h3 className="text-sm font-bold text-slate-900 font-serif">Recent Medical Document Ingestions</h3>
              <button
                onClick={() => onNavigate('board')}
                className="text-xs font-semibold text-[#0d5c4d] hover:underline flex items-center gap-1"
              >
                View Repository <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <p className="text-xs text-slate-500 mb-4">Click any record to inspect both document image and extracted text</p>

            <div className="space-y-2.5">
              {recentDocs.length === 0 ? (
                <div className="py-12 text-center text-slate-400 text-xs">No documents available.</div>
              ) : (
                recentDocs.map((doc) => {
                  const cat = doc.classification?.predicted_category || 'Other';
                  return (
                    <div
                      key={doc.id}
                      onClick={() => onInspectDoc && onInspectDoc(doc)}
                      className="group p-3 bg-slate-50 hover:bg-emerald-50/50 border border-slate-200 hover:border-emerald-300 rounded-2xl flex items-center justify-between gap-3 transition cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className="w-2.5 h-10 rounded-full shrink-0"
                          style={{ backgroundColor: CATEGORY_COLORS[cat] || '#0d5c4d' }}
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-800 truncate group-hover:text-[#0d5c4d] transition">
                            {doc.filename}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            Patient: <strong className="text-slate-700">{doc.patient_name}</strong> • UHID: <span className="font-mono text-[#0d5c4d]">{doc.patient_id}</span> • {cat}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            if (onInspectDoc) onInspectDoc(doc);
                          }}
                          className="flex items-center gap-1 text-[11px] font-semibold text-[#0d5c4d] bg-white border border-[#0d5c4d]/20 hover:border-[#0d5c4d] px-2.5 py-1.5 rounded-lg transition shadow-2xs"
                        >
                          <Eye className="w-3 h-3" />
                          <span>Image + Text</span>
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>Physical segregation destination: <code className="font-mono text-slate-700">uploads/{'{patient_id}'}/{'{category}'}/</code></span>
          </div>
        </div>

      </div>

      {/* Flagged Needs Verification Banner */}
      {needsVerification.length > 0 && (
        <div className="p-5 bg-amber-50 border border-amber-200 rounded-3xl space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <AlertTriangle className="w-5 h-5 text-amber-600" />
              <div>
                <h4 className="text-sm font-bold text-amber-950 font-serif">Human-in-the-Loop Verification Queue ({needsVerification.length})</h4>
                <p className="text-xs text-amber-800">These documents had classification confidence below threshold and require medical review.</p>
              </div>
            </div>
            <button
              onClick={() => onNavigate('board')}
              className="px-4 py-2 rounded-full bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold shadow-xs transition"
            >
              Review Flagged Records
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
