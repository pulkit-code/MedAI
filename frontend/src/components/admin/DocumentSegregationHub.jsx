import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import {
  Upload, FileText, CheckCircle2, AlertTriangle, ChevronRight,
  Folder, Eye, RefreshCw, Sparkles, Filter, Check, ArrowRight,
  ShieldCheck, HelpCircle, Layers, Image as ImageIcon, User, Search
} from 'lucide-react';

const API_BASE = '/api';

const CATEGORIES = [
  'Laboratory',
  'Radiology',
  'Prescription',
  'Discharge Summary',
  'Consultation',
  'Other'
];

// Thumbnail tag color palette
const THUMBNAIL_COLORS = {
  LFT: 'bg-amber-100 text-amber-800 border-amber-300',
  CBC: 'bg-blue-100 text-blue-800 border-blue-300',
  KFT: 'bg-purple-100 text-purple-800 border-purple-300',
  LIPID: 'bg-orange-100 text-orange-800 border-orange-300',
  GLUCOSE: 'bg-pink-100 text-pink-800 border-pink-300',
  TFT: 'bg-teal-100 text-teal-800 border-teal-300',
  URINE: 'bg-cyan-100 text-cyan-800 border-cyan-300',
  ELECTROLYTES: 'bg-indigo-100 text-indigo-800 border-indigo-300',
  'PET-CT': 'bg-violet-100 text-violet-800 border-violet-300',
  'X-RAY': 'bg-slate-100 text-slate-800 border-slate-300',
  MRI: 'bg-indigo-100 text-indigo-800 border-indigo-300',
  CT: 'bg-cyan-100 text-cyan-800 border-cyan-300',
  USG: 'bg-sky-100 text-sky-800 border-sky-300',
  Rx: 'bg-green-100 text-green-800 border-green-300',
  DISCHARGE: 'bg-amber-100 text-amber-900 border-amber-300',
  CONSULT: 'bg-blue-100 text-blue-800 border-blue-300',
  LAB: 'bg-emerald-100 text-emerald-800 border-emerald-300',
  RAD: 'bg-purple-100 text-purple-800 border-purple-300',
  CLINICAL: 'bg-slate-100 text-slate-700 border-slate-300',
};

export default function DocumentSegregationHub({ onInspectDoc, onDataRefresh }) {
  const [subTab, setSubTab] = useState('review'); // 'review' | 'upload' | 'folders'
  const [pendingDocs, setPendingDocs] = useState([]);
  const [allDocs, setAllDocs] = useState([]);
  const [patients, setPatients] = useState([]);
  const [selectedPatientId, setSelectedPatientId] = useState('PAT-001');
  const [patientData, setPatientData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [foldersLoading, setFoldersLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState({});
  const [feedbackMsg, setFeedbackMsg] = useState(null);

  // Upload Form State
  const [uploadFile, setUploadFile] = useState(null);
  const [uploadPatientId, setUploadPatientId] = useState('PAT-001');
  const [uploadEngine, setUploadEngine] = useState('auto');
  const [uploading, setUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState(null);

  // Searchable Patient Selection in Upload
  const [patientSearchQuery, setPatientSearchQuery] = useState('');
  const [showPatientSearchDropdown, setShowPatientSearchDropdown] = useState(false);
  const searchDropdownRef = useRef(null);

  // Staff Classification Form state for review queue
  const [staffCategoryChoices, setStaffCategoryChoices] = useState({});
  const [staffNotes, setStaffNotes] = useState({});

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (selectedPatientId) {
      fetchPatientFolders(selectedPatientId);
    }
  }, [selectedPatientId]);

  // Click outside listener for upload patient dropdown
  useEffect(() => {
    function handleClickOutside(event) {
      if (searchDropdownRef.current && !searchDropdownRef.current.contains(event.target)) {
        setShowPatientSearchDropdown(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [pendingRes, docsRes, patientsRes] = await Promise.all([
        axios.get(`${API_BASE}/verification/pending`).catch(() => ({ data: [] })),
        axios.get(`${API_BASE}/documents`).catch(() => ({ data: [] })),
        axios.get(`${API_BASE}/patients`).catch(() => ({ data: [] }))
      ]);

      setPendingDocs(pendingRes.data || []);
      setAllDocs(docsRes.data || []);
      const pts = patientsRes.data || [];
      setPatients(pts);

      const targetPid = selectedPatientId || (pts.length > 0 ? pts[0].patient_id : 'PAT-001');
      if (pts.length > 0 && !selectedPatientId) {
        setSelectedPatientId(targetPid);
      }
      if (pts.length > 0) {
        fetchPatientFolders(targetPid);
      }
    } catch (err) {
      console.error('Error fetching segregation data:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchPatientFolders = async (pid) => {
    if (!pid) return;
    setFoldersLoading(true);
    try {
      // First try standard patient endpoint which returns patient profile + segregated folders
      const res = await axios.get(`${API_BASE}/patients/${pid}`);
      setPatientData(res.data);
    } catch (err) {
      console.warn('Direct patient load failed, attempting /folders fallback:', err);
      try {
        const res2 = await axios.get(`${API_BASE}/patients/${pid}/folders`);
        setPatientData(res2.data);
      } catch (err2) {
        console.error('Failed to load patient folders:', err2);
      }
    } finally {
      setFoldersLoading(false);
    }
  };

  // Staff Review & Segregate Action (< 75% Confidence Handler)
  const handleStaffClassify = async (docId) => {
    const chosenCategory = staffCategoryChoices[docId] || 'Laboratory';
    const notes = staffNotes[docId] || 'Verified and classified by hospital staff';

    setActionLoading(prev => ({ ...prev, [docId]: true }));
    try {
      const res = await axios.post(`${API_BASE}/verification/${docId}/resolve`, {
        document_id: docId,
        corrected_category: chosenCategory,
        notes: notes
      });

      setFeedbackMsg({
        type: 'success',
        text: `Document classified as '${chosenCategory}' and physically moved to folder 'uploads/${res.data.document.patient_id}/${chosenCategory}/'`
      });

      // Refresh data
      await fetchData();
      if (selectedPatientId) {
        await fetchPatientFolders(selectedPatientId);
      }
      if (onDataRefresh) onDataRefresh();
    } catch (err) {
      console.error('Classification error:', err);
      setFeedbackMsg({
        type: 'error',
        text: 'Failed to update document classification: ' + (err.response?.data?.detail || err.message)
      });
    } finally {
      setActionLoading(prev => ({ ...prev, [docId]: false }));
      setTimeout(() => setFeedbackMsg(null), 6000);
    }
  };

  // Handle Multi-Page Upload
  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    if (!uploadFile) return;

    setUploading(true);
    setUploadResult(null);

    const formData = new FormData();
    formData.append('file', uploadFile);
    formData.append('patient_id', uploadPatientId);
    formData.append('preferred_engine', uploadEngine);
    formData.append('auto_classify', 'true');
    formData.append('auto_parse', 'true');
    formData.append('auto_summarize', 'true');

    try {
      const res = await axios.post(`${API_BASE}/upload`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setUploadResult(res.data);
      setUploadFile(null);
      await fetchData();
      if (uploadPatientId === selectedPatientId) {
        await fetchPatientFolders(uploadPatientId);
      }
      if (onDataRefresh) onDataRefresh();
    } catch (err) {
      console.error('Upload failed:', err);
      setFeedbackMsg({
        type: 'error',
        text: 'Upload failed: ' + (err.response?.data?.detail || err.message)
      });
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-6">

      {/* Feedback Toast */}
      {feedbackMsg && (
        <div className={`p-4 rounded-2xl flex items-center justify-between text-xs font-semibold shadow-sm transition ${
          feedbackMsg.type === 'success' 
            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' 
            : 'bg-rose-50 text-rose-800 border border-rose-200'
        }`}>
          <div className="flex items-center gap-2">
            {feedbackMsg.type === 'success' ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : <AlertTriangle className="w-4 h-4 text-rose-600" />}
            <span>{feedbackMsg.text}</span>
          </div>
          <button onClick={() => setFeedbackMsg(null)} className="text-slate-400 hover:text-slate-600">✕</button>
        </div>
      )}

      {/* Top Header Card with Tabs */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-[#0d5c4d]">
                Bio_ClinicalBERT & RapidOCR
              </span>
              <span className="text-xs font-semibold text-slate-400">75% Confidence Guardrail</span>
            </div>
            <h2 className="text-xl font-serif font-bold text-slate-900">Clinical Document Segregation Engine</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Multi-page PDF extraction, image classification, confidence threshold evaluation, and automated folder segregation.
            </p>
          </div>

          {/* Sub Navigation Tabs */}
          <div className="inline-flex p-1 rounded-2xl bg-slate-100/90 border border-slate-200/80 self-start md:self-auto">
            <button
              onClick={() => setSubTab('review')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
                subTab === 'review'
                  ? 'bg-white text-[#0d5c4d] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
              Staff Review Queue
              {pendingDocs.length > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-amber-500 text-white text-[10px]">
                  {pendingDocs.length}
                </span>
              )}
            </button>

            <button
              onClick={() => setSubTab('upload')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
                subTab === 'upload'
                  ? 'bg-white text-[#0d5c4d] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Upload className="w-3.5 h-3.5 text-[#0d5c4d]" />
              Ingest & Split PDF
            </button>

            <button
              onClick={() => setSubTab('folders')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
                subTab === 'folders'
                  ? 'bg-white text-[#0d5c4d] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Folder className="w-3.5 h-3.5 text-[#0d5c4d]" />
              Patient Folders
            </button>
          </div>
        </div>

        {/* Dynamic Sub-tab Body */}
        <div className="pt-6">

          {/* 1. STAFF REVIEW QUEUE TAB */}
          {subTab === 'review' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Documents Flagged for Staff Classification</h3>
                  <p className="text-xs text-slate-500">
                    Documents with classification confidence score &lt; 75% or ambiguous clinical features. Select correct category to segregate.
                  </p>
                </div>
                <button
                  onClick={fetchData}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs text-slate-600 hover:bg-slate-50 flex items-center gap-1.5 font-semibold"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Refresh
                </button>
              </div>

              {pendingDocs.length === 0 ? (
                <div className="text-center py-12 px-4 rounded-3xl bg-emerald-50/40 border border-emerald-100">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-[#0d5c4d] mx-auto flex items-center justify-center mb-3">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <h4 className="text-sm font-bold text-emerald-950">Review Queue Empty</h4>
                  <p className="text-xs text-emerald-800/80 max-w-md mx-auto mt-1">
                    All ingested medical documents met the &ge; 75% confidence threshold and have been automatically segregated into patient clinical folders!
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4">
                  {pendingDocs.map((doc) => {
                    const confidencePct = Math.round((doc.classification?.confidence_score || 0.5) * 100);
                    const selectedCat = staffCategoryChoices[doc.id] || doc.classification?.predicted_category || 'Laboratory';
                    const tag = doc.classification?.thumbnail_tag || doc.thumbnail_tag;
                    const subType = doc.classification?.sub_type || doc.sub_type;
                    const tagColor = tag ? (THUMBNAIL_COLORS[tag] || 'bg-slate-100 text-slate-700 border-slate-300') : null;

                    return (
                      <div
                        key={doc.id}
                        className="bg-white rounded-3xl p-5 border border-amber-200/90 shadow-xs hover:border-amber-300 transition flex flex-col lg:flex-row lg:items-center justify-between gap-6"
                      >
                        {/* Left: Document Scan Thumbnail & Basic Info */}
                        <div className="flex items-start gap-4 flex-1 min-w-0">
                          {/* Image preview thumbnail */}
                          <div 
                            onClick={() => onInspectDoc(doc)}
                            className="w-20 h-24 rounded-2xl bg-slate-100 border border-slate-200 overflow-hidden shrink-0 relative cursor-pointer group shadow-xs"
                          >
                            <img
                              src={`/api/documents/${doc.id}/image`}
                              alt={doc.filename}
                              className="w-full h-full object-cover group-hover:scale-105 transition"
                              onError={(e) => {
                                e.target.onerror = null;
                                e.target.src = 'https://via.placeholder.com/150x200?text=Scan';
                              }}
                            />
                            <div className="absolute inset-0 bg-slate-900/30 opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-white">
                              <Eye className="w-4 h-4" />
                            </div>
                          </div>

                          {/* Details */}
                          <div className="space-y-1.5 flex-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-xs font-bold text-slate-900 truncate max-w-sm">
                                {doc.filename}
                              </span>
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200">
                                {confidencePct}% Confidence
                              </span>
                              {tag && (
                                <span
                                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${tagColor}`}
                                  title={subType || tag}
                                >
                                  🏷 {tag}
                                </span>
                              )}
                              <span className="text-[10px] font-semibold text-slate-500">
                                Patient: <strong className="text-slate-700">{doc.patient_name}</strong> ({doc.patient_id})
                              </span>
                            </div>

                            <p className="text-[11px] text-slate-500 line-clamp-2 bg-slate-50 p-2 rounded-xl border border-slate-100">
                              {doc.raw_text ? doc.raw_text.slice(0, 180) + '...' : 'Scanned document image preview available.'}
                            </p>

                            <div className="text-[10px] text-amber-700 font-medium">
                              ⚠️ {doc.verification_reason || 'Below 75% threshold. Clinician confirmation required.'}
                            </div>
                          </div>
                        </div>

                        {/* Right: Staff Categorization Selector & Confirm Button */}
                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0 bg-amber-50/40 p-3.5 rounded-2xl border border-amber-100">
                          <div>
                            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                              Classify Category:
                            </label>
                            <select
                              value={selectedCat}
                              onChange={(e) => setStaffCategoryChoices({ ...staffCategoryChoices, [doc.id]: e.target.value })}
                              className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800 focus:ring-2 focus:ring-[#0d5c4d] outline-none"
                            >
                              {CATEGORIES.map(cat => (
                                <option key={cat} value={cat}>{cat}</option>
                              ))}
                            </select>
                          </div>

                          <div className="flex items-center gap-2 pt-2 sm:pt-4">
                            <button
                              onClick={() => handleStaffClassify(doc.id)}
                              disabled={actionLoading[doc.id]}
                              className="px-4 py-2 rounded-xl bg-[#0d5c4d] hover:bg-[#0a463b] text-white text-xs font-bold transition flex items-center gap-1.5 shadow-sm disabled:opacity-50"
                            >
                              {actionLoading[doc.id] ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                              Confirm & Segregate
                            </button>

                            <button
                              onClick={() => onInspectDoc(doc)}
                              className="px-3 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold transition flex items-center gap-1"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              Inspect
                            </button>
                          </div>
                        </div>

                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* 2. INGEST & SPLIT MULTI-PAGE PDF TAB */}
          {subTab === 'upload' && (
            <div className="space-y-6">
              <form onSubmit={handleUploadSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="relative" ref={searchDropdownRef}>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-bold text-slate-700">
                        Target Patient (Search by Name):
                      </label>
                      {patients.find(p => p.patient_id === uploadPatientId) && (
                        <span className="text-[10px] font-bold text-[#0d5c4d] bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                          ✓ {patients.find(p => p.patient_id === uploadPatientId).full_name || patients.find(p => p.patient_id === uploadPatientId).name} ({uploadPatientId})
                        </span>
                      )}
                    </div>

                    <div className="relative">
                      <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <input
                        type="text"
                        placeholder="Type name (e.g. Noor Fatima, Eleanor), phone, or UHID..."
                        value={patientSearchQuery}
                        onChange={(e) => {
                          setPatientSearchQuery(e.target.value);
                          setShowPatientSearchDropdown(true);
                        }}
                        onFocus={() => setShowPatientSearchDropdown(true)}
                        className="w-full pl-10 pr-8 py-2.5 rounded-2xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 focus:ring-2 focus:ring-[#0d5c4d] focus:border-[#0d5c4d] outline-none transition"
                      />
                      {patientSearchQuery && (
                        <button
                          type="button"
                          onClick={() => { setPatientSearchQuery(''); }}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs font-bold"
                        >
                          ✕
                        </button>
                      )}
                    </div>

                    {/* Filtered Dropdown */}
                    {showPatientSearchDropdown && (
                      <div className="absolute top-full left-0 right-0 mt-1.5 bg-white border border-slate-200 rounded-2xl shadow-xl z-30 max-h-56 overflow-y-auto">
                        {patients.filter(p => {
                          if (!patientSearchQuery.trim()) return true;
                          const q = patientSearchQuery.toLowerCase().trim();
                          return (
                            (p.full_name || p.name || '').toLowerCase().includes(q) ||
                            (p.patient_id || '').toLowerCase().includes(q) ||
                            (p.phone || '').toLowerCase().includes(q)
                          );
                        }).length === 0 ? (
                          <div className="p-3 text-center text-xs text-slate-400">
                            No patient found matching "{patientSearchQuery}"
                          </div>
                        ) : (
                          patients.filter(p => {
                            if (!patientSearchQuery.trim()) return true;
                            const q = patientSearchQuery.toLowerCase().trim();
                            return (
                              (p.full_name || p.name || '').toLowerCase().includes(q) ||
                              (p.patient_id || '').toLowerCase().includes(q) ||
                              (p.phone || '').toLowerCase().includes(q)
                            );
                          }).map(p => {
                            const isSelected = p.patient_id === uploadPatientId;
                            return (
                              <button
                                key={p.patient_id}
                                type="button"
                                onClick={() => {
                                  setUploadPatientId(p.patient_id);
                                  setPatientSearchQuery(`${p.full_name || p.name} (${p.patient_id})`);
                                  setShowPatientSearchDropdown(false);
                                }}
                                className={`w-full px-4 py-2.5 text-left text-xs transition flex items-center justify-between border-b border-slate-100 last:border-0 hover:bg-emerald-50 ${
                                  isSelected ? 'bg-emerald-50/80 font-bold text-[#0d5c4d]' : 'text-slate-800'
                                }`}
                              >
                                <div>
                                  <div className="font-bold text-slate-900">{p.full_name || p.name}</div>
                                  <div className="text-[11px] text-slate-500">
                                    UHID: <span className="font-mono text-[#0d5c4d]">{p.patient_id}</span>
                                    {p.phone ? ` • 📞 ${p.phone}` : ''}
                                    {p.age ? ` • Age ${p.age}` : ''}
                                  </div>
                                </div>
                                {isSelected && (
                                  <Check className="w-4 h-4 text-[#0d5c4d] shrink-0" />
                                )}
                              </button>
                            );
                          })
                        )}
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      OCR Engine:
                    </label>
                    <select
                      value={uploadEngine}
                      onChange={(e) => setUploadEngine(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 focus:ring-2 focus:ring-[#0d5c4d] outline-none"
                    >
                      <option value="auto">Automatic (PyMuPDF + RapidOCR Fallback)</option>
                      <option value="ocr_only">Force RapidOCR Engine</option>
                    </select>
                  </div>
                </div>

                {/* Drag and Drop Zone */}
                <div className="border-2 border-dashed border-slate-200 rounded-3xl p-8 text-center hover:border-[#0d5c4d] transition bg-slate-50/50">
                  <div className="w-12 h-12 rounded-2xl bg-[#e8f5f1] text-[#0d5c4d] mx-auto flex items-center justify-center mb-3">
                    <Upload className="w-6 h-6" />
                  </div>
                  <h4 className="text-sm font-bold text-slate-900">Upload Clinical Document / Scanned Multi-Page PDF</h4>
                  <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                    Supports multi-page grouped documents (e.g. Lab and PET-CT combined). The engine decomposes each page image, performs OCR, and segregates based on &ge;75% confidence.
                  </p>

                  <input
                    type="file"
                    id="doc-file-input"
                    className="hidden"
                    accept=".pdf,.png,.jpg,.jpeg,.webp,.txt"
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        setUploadFile(e.target.files[0]);
                      }
                    }}
                  />

                  <div className="mt-4 flex items-center justify-center gap-3">
                    <label
                      htmlFor="doc-file-input"
                      className="px-5 py-2.5 rounded-full bg-[#0d5c4d] hover:bg-[#0a463b] text-white text-xs font-bold transition cursor-pointer shadow-sm"
                    >
                      Choose File
                    </label>
                    {uploadFile && (
                      <span className="text-xs font-semibold text-slate-700 bg-white px-3 py-1.5 rounded-full border border-slate-200">
                        {uploadFile.name} ({(uploadFile.size / 1024).toFixed(1)} KB)
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={!uploadFile || uploading}
                    className="px-6 py-3 rounded-full bg-[#0d5c4d] hover:bg-[#0a463b] text-white text-xs font-bold transition shadow-sm disabled:opacity-50 flex items-center gap-2"
                  >
                    {uploading ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        Decomposing & Classifying Pages...
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4" />
                        Run Segregation Pipeline
                      </>
                    )}
                  </button>
                </div>
              </form>

              {/* Upload Result Preview */}
              {uploadResult && (
                <div className="mt-6 p-6 rounded-3xl bg-emerald-50/60 border border-emerald-200 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-emerald-900 font-bold text-sm">
                      <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                      <span>{uploadResult.message}</span>
                    </div>
                    <span className="text-xs font-bold px-3 py-1 rounded-full bg-emerald-100 text-emerald-800">
                      {uploadResult.total_pages_processed} Pages Decomposed
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {uploadResult.all_documents?.map((d, i) => {
                      const tag = d.classification?.thumbnail_tag || d.thumbnail_tag;
                      const tagColor = tag ? (THUMBNAIL_COLORS[tag] || 'bg-slate-100 text-slate-700 border-slate-300') : null;
                      return (
                        <div
                          key={d.id}
                          className="p-3.5 rounded-2xl bg-white border border-emerald-100 shadow-xs flex items-center justify-between"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-9 h-11 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden shrink-0">
                              <img
                                src={`/api/documents/${d.id}/image`}
                                alt={d.filename}
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-slate-900 truncate">
                                Page {d.page_number || (i + 1)}
                              </div>
                              <div className="flex items-center gap-1 flex-wrap">
                                <div className="text-[10px] font-semibold text-[#0d5c4d]">
                                  {d.classification?.predicted_category} ({Math.round(d.classification?.confidence_score * 100)}%)
                                </div>
                                {tag && (
                                  <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full border ${tagColor}`}>
                                    {tag}
                                  </span>
                                )}
                              </div>
                              <div className="text-[9px] text-slate-400 truncate">
                                📁 {d.folder_path}
                              </div>
                            </div>
                          </div>

                          <button
                            onClick={() => onInspectDoc(d)}
                            className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-600"
                            title="Inspect Dual Viewer"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 3. PATIENT FOLDERS & SEGREGATED REPOSITORY */}
          {subTab === 'folders' && (
            <div className="space-y-4">
              {/* Patient Selector Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
                <div className="flex items-center gap-2">
                  <User className="w-4 h-4 text-[#0d5c4d]" />
                  <span className="text-xs font-bold text-slate-700">Select Patient Folder:</span>
                  <select
                    value={selectedPatientId}
                    onChange={(e) => setSelectedPatientId(e.target.value)}
                    className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-900 outline-none"
                  >
                    {patients.map(p => (
                      <option key={p.patient_id} value={p.patient_id}>
                        {p.full_name || p.name} ({p.patient_id}) - {p.document_count || 0} docs
                      </option>
                    ))}
                  </select>
                </div>

                {patientData?.patient && (
                  <div className="flex items-center gap-3 text-xs text-slate-600">
                    <span>Age: <strong>{patientData.patient.age}</strong></span>
                    <span>•</span>
                    <span>Blood: <strong>{patientData.patient.blood_group || 'O+'}</strong></span>
                    <span>•</span>
                    <span className="font-semibold text-[#0d5c4d]">
                      {patientData.total_documents} Segregated Documents
                    </span>
                  </div>
                )}
              </div>

              {/* Categorized Folders Grid */}
              {patientData?.folders ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {Object.entries(patientData.folders).map(([folderCat, docs]) => (
                    <div
                      key={folderCat}
                      className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-lg bg-[#e8f5f1] text-[#0d5c4d] flex items-center justify-center font-bold text-xs">
                            <Folder className="w-4 h-4" />
                          </div>
                          <div>
                            <span className="text-xs font-bold text-slate-900">{folderCat}</span>
                            <span className="ml-2 text-[10px] text-slate-400 font-mono">
                              uploads/{selectedPatientId}/{folderCat}/
                            </span>
                          </div>
                        </div>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                          {docs.length} files
                        </span>
                      </div>

                      {docs.length === 0 ? (
                        <div className="p-3 text-center text-[11px] text-slate-400 bg-slate-50/50 rounded-xl">
                          No documents in this category
                        </div>
                      ) : (
                        <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                          {docs.map(doc => {
                            const tag = doc.classification?.thumbnail_tag || doc.thumbnail_tag;
                            const subType = doc.classification?.sub_type || doc.sub_type;
                            const tagColor = tag ? (THUMBNAIL_COLORS[tag] || 'bg-slate-100 text-slate-700 border-slate-300') : null;
                            return (
                              <div
                                key={doc.id}
                                onClick={() => onInspectDoc(doc)}
                                className="p-2 rounded-xl bg-slate-50 hover:bg-[#e8f5f1] border border-slate-100 transition flex items-center justify-between cursor-pointer group"
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  <div className="w-6 h-8 rounded bg-slate-200 overflow-hidden shrink-0">
                                    <img
                                      src={`/api/documents/${doc.id}/image`}
                                      alt={doc.filename}
                                      className="w-full h-full object-cover"
                                    />
                                  </div>
                                  <div className="min-w-0">
                                    <div className="text-[11px] font-bold text-slate-800 truncate group-hover:text-[#0d5c4d]">
                                      {doc.filename}
                                    </div>
                                    <div className="flex items-center gap-1.5 mt-0.5">
                                      <div className="text-[9px] text-slate-400 truncate">
                                        {doc.upload_timestamp?.slice(0, 10)}
                                      </div>
                                      {tag && (
                                        <span
                                          className={`text-[8px] font-bold px-1.5 py-0.5 rounded-full border ${tagColor} shrink-0`}
                                          title={subType || tag}
                                        >
                                          {tag}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                </div>

                                <span className="text-[10px] font-bold text-[#0d5c4d] opacity-0 group-hover:opacity-100 transition flex items-center gap-0.5">
                                  Inspect <Eye className="w-3 h-3" />
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : foldersLoading ? (
                <div className="p-12 text-center text-xs text-[#0d5c4d] flex items-center justify-center gap-2 bg-slate-50 rounded-3xl border border-slate-200">
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Loading segregated folders for {selectedPatientId}...</span>
                </div>
              ) : (
                <div className="p-8 text-center text-xs text-slate-500 bg-white border border-slate-200 rounded-3xl space-y-3">
                  <Folder className="w-8 h-8 mx-auto text-slate-300" />
                  <p className="font-semibold text-slate-700">No folder data available for {selectedPatientId}.</p>
                  <button
                    onClick={() => fetchPatientFolders(selectedPatientId)}
                    className="px-4 py-2 rounded-full bg-[#0d5c4d] text-white text-xs font-bold hover:bg-[#0a463b] transition"
                  >
                    Refresh Patient Folders
                  </button>
                </div>
              )}
            </div>
          )}

        </div>
      </div>

    </div>
  );
}
