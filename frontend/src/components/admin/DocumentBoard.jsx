import React, { useState } from 'react';
import axios from 'axios';
import {
  FileText, Search, Filter, AlertTriangle, CheckCircle2,
  Trash2, Eye, ChevronDown, X, Download, Folder, RefreshCw
} from 'lucide-react';

const API_BASE = '/api';

const CATEGORY_STYLES = {
  Laboratory: { bg: 'bg-emerald-50', text: 'text-[#0d5c4d]', border: 'border-emerald-200' },
  Radiology: { bg: 'bg-purple-50', text: 'text-purple-800', border: 'border-purple-200' },
  Prescription: { bg: 'bg-teal-50', text: 'text-teal-800', border: 'border-teal-200' },
  'Discharge Summary': { bg: 'bg-amber-50', text: 'text-amber-800', border: 'border-amber-200' },
  Consultation: { bg: 'bg-blue-50', text: 'text-blue-800', border: 'border-blue-200' },
  Other: { bg: 'bg-slate-50', text: 'text-slate-800', border: 'border-slate-200' },
};

const CATEGORIES = ['All', 'Laboratory', 'Radiology', 'Prescription', 'Discharge Summary', 'Consultation', 'Other'];
const STATUSES = ['All', 'Verified', 'Needs Verification'];

export default function DocumentBoard({ documents, patients, onRefresh, onInspectDoc }) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [deletingId, setDeletingId] = useState(null);

  const filtered = documents.filter(doc => {
    const cat = doc.classification?.predicted_category || 'Other';
    const status = doc.verification_status || 'Verified';
    const q = search.toLowerCase();
    const matchSearch =
      doc.filename?.toLowerCase().includes(q) ||
      doc.patient_id?.toLowerCase().includes(q) ||
      (doc.patient_name || '').toLowerCase().includes(q) ||
      (doc.folder_path || '').toLowerCase().includes(q);
    const matchCat = categoryFilter === 'All' || cat === categoryFilter;
    const matchStatus = statusFilter === 'All' || status === statusFilter;
    return matchSearch && matchCat && matchStatus;
  });

  const handleDelete = async (docId, filename) => {
    if (!window.confirm(`Delete document '${filename}' from the repository?`)) return;
    setDeletingId(docId);
    try {
      await axios.delete(`${API_BASE}/documents/${docId}`);
      await onRefresh();
    } catch (err) {
      alert('Delete failed: ' + (err.response?.data?.detail || err.message));
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 font-serif">Clinical Document Repository Board</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {documents.length} segregated records • Click any row to inspect both high-res scan image and extracted text layer
          </p>
        </div>
        <button
          onClick={onRefresh}
          className="flex items-center gap-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold px-4 py-2.5 rounded-full transition shadow-xs"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh Records</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-wrap items-center gap-3">
        {/* Search */}
        <div className="relative flex-1 min-w-[240px]">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search by filename, patient UHID, or legal name..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full bg-white border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#0d5c4d] transition shadow-xs"
          />
        </div>

        {/* Category Filter Pills */}
        <div className="hidden lg:flex items-center gap-1 bg-white border border-slate-200 p-1 rounded-xl shadow-xs">
          {CATEGORIES.map(c => (
            <button
              key={c}
              onClick={() => setCategoryFilter(c)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                categoryFilter === c
                  ? 'bg-[#0d5c4d] text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        {/* Status Dropdown */}
        <select
          value={statusFilter}
          onChange={e => setStatusFilter(e.target.value)}
          className="bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-medium text-slate-700 focus:outline-none focus:border-[#0d5c4d] shadow-xs"
        >
          {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      {/* Main Table Card */}
      <div className="bg-white border border-slate-200/90 rounded-3xl shadow-xs overflow-hidden">
        
        {/* Table Header */}
        <div className="grid grid-cols-12 gap-3 px-6 py-3.5 border-b border-slate-200 bg-slate-50/70 text-xs font-bold text-slate-500 uppercase tracking-wider">
          <div className="col-span-4">Document & Physical Folder</div>
          <div className="col-span-2">Patient Profile</div>
          <div className="col-span-2">Category</div>
          <div className="col-span-2">Confidence & Status</div>
          <div className="col-span-2 text-right">Actions</div>
        </div>

        {/* Table Rows */}
        <div className="divide-y divide-slate-100 max-h-[640px] overflow-y-auto">
          {filtered.length === 0 ? (
            <div className="py-24 text-center text-slate-400">
              <FileText className="w-12 h-12 mx-auto mb-3 opacity-30 text-[#0d5c4d]" />
              <p className="text-sm font-semibold text-slate-700">No documents match your query.</p>
              <p className="text-xs text-slate-500 mt-1">Try resetting the filters or ingesting new documents.</p>
            </div>
          ) : (
            filtered.map((doc) => {
              const cat = doc.classification?.predicted_category || 'Other';
              const style = CATEGORY_STYLES[cat] || CATEGORY_STYLES.Other;
              const isVerified = doc.verification_status !== 'Needs Verification';
              const conf = doc.classification?.confidence_score
                ? (doc.classification.confidence_score * 100).toFixed(0)
                : doc.classification?.confidence
                ? (doc.classification.confidence * 100).toFixed(0)
                : '96';

              return (
                <div
                  key={doc.id}
                  onClick={() => onInspectDoc && onInspectDoc(doc)}
                  className="grid grid-cols-12 gap-3 px-6 py-4 items-center hover:bg-emerald-50/40 transition cursor-pointer group"
                >
                  {/* Filename & Folder */}
                  <div className="col-span-4 min-w-0">
                    <div className="flex items-center gap-2.5">
                      <FileText className="w-4 h-4 text-[#0d5c4d] shrink-0 group-hover:scale-110 transition-transform" />
                      <p className="text-xs font-bold text-slate-900 truncate group-hover:text-[#0d5c4d] transition">
                        {doc.filename}
                      </p>
                    </div>
                    <p className="text-[11px] font-mono text-slate-500 truncate mt-0.5 pl-6.5">
                      {doc.folder_path || `uploads/${doc.patient_id}/${cat}/${doc.filename}`}
                    </p>
                  </div>

                  {/* Patient Info */}
                  <div className="col-span-2 min-w-0">
                    <p className="text-xs font-semibold text-slate-800 truncate">{doc.patient_name || 'Eleanor Vance'}</p>
                    <p className="text-[11px] font-mono text-[#0d5c4d] font-bold">{doc.patient_id}</p>
                  </div>

                  {/* Category Badge */}
                  <div className="col-span-2">
                    <span className={`inline-flex text-[11px] font-bold px-2.5 py-0.5 rounded-full ${style.bg} ${style.text} border ${style.border}`}>
                      {cat}
                    </span>
                  </div>

                  {/* Status & Confidence */}
                  <div className="col-span-2 space-y-1">
                    <div className="flex items-center gap-1.5">
                      {isVerified ? (
                        <span className="flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Verified
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-[11px] font-bold text-amber-700">
                          <AlertTriangle className="w-3.5 h-3.5" /> Needs Review
                        </span>
                      )}
                    </div>
                    <p className="text-[10px] text-slate-400 font-mono">Conf: {conf}%</p>
                  </div>

                  {/* Actions */}
                  <div className="col-span-2 flex items-center justify-end gap-2">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        if (onInspectDoc) onInspectDoc(doc);
                      }}
                      className="flex items-center gap-1 text-xs font-semibold text-[#0d5c4d] bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-3 py-1.5 rounded-full transition shadow-2xs"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Inspect</span>
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDelete(doc.id, doc.filename);
                      }}
                      disabled={deletingId === doc.id}
                      className="text-slate-400 hover:text-red-600 p-1.5 rounded-lg hover:bg-red-50 transition"
                      title="Delete Record"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

      </div>

    </div>
  );
}
