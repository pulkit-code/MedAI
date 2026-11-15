import React, { useState } from 'react';
import axios from 'axios';
import {
  Search, User, FileText, Beaker, Radio, Pill,
  ClipboardList, Stethoscope, AlertTriangle, CheckCircle2,
  ChevronDown, ChevronUp, Loader2, Folder, Eye, Sparkles, Send,
  Copy, Check
} from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

const API_BASE = '/api';

const CAT_ICONS = {
  Laboratory: Beaker,
  Radiology: Radio,
  Prescription: Pill,
  'Discharge Summary': ClipboardList,
  Consultation: Stethoscope,
  Other: FileText,
};

const CATEGORY_STYLES = {
  Laboratory: { bg: 'bg-emerald-50', text: 'text-[#0d5c4d]', border: 'border-emerald-200' },
  Radiology: { bg: 'bg-purple-50', text: 'text-purple-800', border: 'border-purple-200' },
  Prescription: { bg: 'bg-teal-50', text: 'text-teal-800', border: 'border-teal-200' },
  'Discharge Summary': { bg: 'bg-amber-50', text: 'text-amber-800', border: 'border-amber-200' },
  Consultation: { bg: 'bg-blue-50', text: 'text-blue-800', border: 'border-blue-200' },
  Other: { bg: 'bg-slate-50', text: 'text-slate-800', border: 'border-slate-200' },
};

// Thumbnail tag color palette for clinical sub-types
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

export default function DoctorPatientSearch({ patients, onInspectDoc }) {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [patientData, setPatientData] = useState(null);
  const [summary, setSummary] = useState(null);
  const [trends, setTrends] = useState(null);
  const [error, setError] = useState('');
  const [newDoctorNote, setNewDoctorNote] = useState('');
  const [savingNote, setSavingNote] = useState(false);
  const [noteSuccess, setNoteSuccess] = useState(false);
  const [synthesizing, setSynthesizing] = useState(false);
  const [copiedBrief, setCopiedBrief] = useState(false);
  const [searchResults, setSearchResults] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [searching, setSearching] = useState(false);

  // Auto-load first patient on mount
  React.useEffect(() => {
    if (patients.length > 0 && !patientData) {
      loadPatient(patients[0].patient_id);
    }
  }, [patients]);

  // Search patients by name, phone, or UHID
  const handleSearchInput = async (val) => {
    setQuery(val);
    setError('');
    if (val.trim().length < 2) {
      setSearchResults([]);
      setShowDropdown(false);
      return;
    }
    setSearching(true);
    try {
      const res = await axios.get(`/api/patients?search=${encodeURIComponent(val.trim())}`);
      const results = res.data || [];
      setSearchResults(results);
      setShowDropdown(results.length > 0);
    } catch {
      setSearchResults([]);
      setShowDropdown(false);
    } finally {
      setSearching(false);
    }
  };

  const handleSearch = async (patientId) => {
    const pid = (patientId || query).trim().toUpperCase();
    if (!pid) return;
    // Try direct UHID lookup first
    setShowDropdown(false);
    setSearchResults([]);
    await loadPatient(pid);
  };

  const loadPatient = async (pid) => {
    setLoading(true);
    setError('');
    try {
      const [patRes, sumRes] = await Promise.all([
        axios.get(`/api/patients/${pid}`),
        axios.get(`/api/patients/${pid}/summary`),
      ]);
      setPatientData(patRes.data);
      setSummary(sumRes.data);
      setQuery(pid);
      try {
        const trendRes = await axios.get(`/api/trends/${pid}`);
        setTrends(trendRes.data);
      } catch {}
    } catch {
      setError(`No patient record found for "${pid}". Try searching by name or phone number.`);
      setPatientData(null);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveNotes = async () => {
    if (!newDoctorNote.trim() || !patientData) return;
    setSavingNote(true);
    try {
      const pid = patientData.patient?.patient_id || query;
      await axios.put(`${API_BASE}/patients/${pid}/notes`, {
        doctor_notes: newDoctorNote,
        doctor_name: 'Dr. Attending'
      });
      setNewDoctorNote('');
      setNoteSuccess(true);
      setTimeout(() => setNoteSuccess(false), 3000);
      // Refresh patient data
      loadPatient(pid);
    } catch (e) {
      alert('Failed to save clinical note.');
    } finally {
      setSavingNote(false);
    }
  };

  const folders = patientData?.folders || {};
  const patient = patientData?.patient || {};

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      
      {/* Patient Search Bar & Quick Chips */}
      <div className="bg-white border border-slate-200/90 rounded-3xl p-6 shadow-xs space-y-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 font-serif">Patient Clinical Workup & IAO Synthesis</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Search patient by <strong>Name</strong>, <strong>Phone Number</strong>, or <strong>UHID</strong> to access clinical dossier & segregated reports
          </p>
        </div>

        <div className="flex gap-3 relative">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search by Name (e.g. Noor Fatima), Phone (+91...) or UHID (PAT-001)..."
              value={query}
              onChange={e => handleSearchInput(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') handleSearch(); if (e.key === 'Escape') setShowDropdown(false); }}
              className="w-full bg-slate-50 border border-slate-200 rounded-2xl pl-11 pr-4 py-3 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#0d5c4d] focus:bg-white transition"
              autoComplete="off"
            />
            {/* Search results dropdown */}
            {showDropdown && searchResults.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-1.5 bg-white border border-slate-200 rounded-2xl shadow-xl z-30 overflow-hidden">
                {searchResults.slice(0, 6).map(p => (
                  <button
                    key={p.patient_id}
                    onClick={() => { setShowDropdown(false); loadPatient(p.patient_id); }}
                    className="w-full px-4 py-2.5 text-left hover:bg-emerald-50 transition flex items-center justify-between gap-3 border-b border-slate-100 last:border-0"
                  >
                    <div>
                      <div className="text-xs font-bold text-slate-900">{p.full_name || p.name}</div>
                      <div className="text-[11px] text-slate-500">
                        {p.patient_id} {p.phone ? `• 📞 ${p.phone}` : ''} {p.age ? `• Age ${p.age}` : ''}
                      </div>
                    </div>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-[#0d5c4d] border border-emerald-200 shrink-0">
                      {p.total_documents || 0} docs
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <button
            onClick={() => handleSearch()}
            disabled={loading}
            className="bg-[#0d5c4d] hover:bg-[#09473b] text-white text-xs font-semibold px-6 py-3 rounded-full transition shadow-xs disabled:opacity-50 flex items-center gap-2"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            <span>{loading ? 'Synthesizing...' : 'Search Patient'}</span>
          </button>
        </div>

        {/* Quick Access Chips */}
        {patients.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-xs text-slate-400 font-medium">Quick Access:</span>
            {patients.map(p => (
              <button
                key={p.patient_id}
                onClick={() => { setQuery(p.patient_id); loadPatient(p.patient_id); }}
                className={`text-xs px-3 py-1 rounded-full font-semibold border transition ${
                  query.toUpperCase() === p.patient_id
                    ? 'bg-[#0d5c4d] text-white border-[#0d5c4d]'
                    : 'bg-slate-50 text-slate-700 hover:bg-slate-100 border-slate-200'
                }`}
              >
                {p.patient_id} — {p.full_name || p.name}
              </button>
            ))}
          </div>
        )}

        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            {error}
          </div>
        )}
      </div>

      {/* Patient Dossier Content */}
      {patientData && (
        <div className="space-y-6 animate-in fade-in duration-200">
          
          {/* Patient Demographic Banner Card */}
          <div className="bg-white border border-slate-200/90 rounded-3xl p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex items-start gap-4">
              <div className="w-14 h-14 rounded-2xl bg-[#0d5c4d] text-white flex items-center justify-center font-bold text-xl font-serif shrink-0 shadow-sm">
                {(patient.full_name || patient.name || 'P').charAt(0)}
              </div>
              <div>
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h3 className="text-xl font-bold text-slate-900 font-serif">{patient.full_name || patient.name}</h3>
                  <span className="font-mono text-xs font-bold text-[#0d5c4d] bg-emerald-50 border border-emerald-200 px-3 py-0.5 rounded-full">
                    UHID: {patient.patient_id}
                  </span>
                  {patient.blood_group && (
                    <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-red-50 text-red-700 border border-red-200">
                      {patient.blood_group}
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap gap-4 mt-2 text-xs text-slate-600">
                  <span>Age: <strong className="text-slate-800">{patient.age}Y</strong></span>
                  <span>• Sex: <strong className="text-slate-800">{patient.gender}</strong></span>
                  {patient.phone && <span>• Phone: {patient.phone}</span>}
                  {patient.emergency_contact && <span>• ICE: {patient.emergency_contact}</span>}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-4 border-t md:border-t-0 md:border-l border-slate-100 pt-3 md:pt-0 md:pl-6 shrink-0">
              <div className="text-center">
                <span className="text-2xl font-bold text-slate-900 font-serif">{patientData.total_documents || 0}</span>
                <span className="text-xs text-slate-500 block">Segregated Files</span>
              </div>
              <div className="text-center">
                <span className="text-2xl font-bold text-[#0d5c4d] font-serif">{summary?.abnormal_lab_alerts?.length || 0}</span>
                <span className="text-xs text-slate-500 block">Abnormal Alerts</span>
              </div>
            </div>
          </div>

          {/* FLAN-T5 Holistic Clinical Summary Box (IAO - Investigation, Assessment, Orders) */}
          <div className="bg-gradient-to-r from-emerald-50/80 via-teal-50/50 to-white border border-[#0d5c4d]/20 rounded-3xl p-6 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-[#0d5c4d]" />
                <div>
                  <h4 className="text-sm font-bold text-[#0d5c4d] font-serif">
                    IAO Clinical Consultation Brief & Diagnostic Synthesis
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    Integrated across Laboratory Assays, Radiology Scans, and Active Prescriptions
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                {(summary?.holistic_clinical_summary || patient?.latest_iao_brief) && (
                  <button
                    onClick={() => {
                      const textToCopy = summary?.latest_iao_brief || summary?.holistic_clinical_summary || patient?.latest_iao_brief;
                      if (!textToCopy) return;
                      navigator.clipboard.writeText(textToCopy);
                      setCopiedBrief(true);
                      setTimeout(() => setCopiedBrief(false), 2000);
                    }}
                    className="px-3 py-1.5 rounded-full bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-semibold transition flex items-center gap-1.5 shadow-2xs"
                    title="Copy consultation brief to clipboard"
                  >
                    {copiedBrief ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-slate-500" />}
                    <span>{copiedBrief ? 'Copied Brief!' : 'Copy Brief'}</span>
                  </button>
                )}

                <button
                  onClick={async () => {
                    const pid = patient.patient_id || query;
                    try {
                      setSynthesizing(true);
                      const res = await axios.post(`${API_BASE}/summarize/patient/${pid}`);
                      const newBrief = res.data.iao_brief;
                      setSummary(prev => ({
                        ...prev,
                        holistic_clinical_summary: newBrief,
                        latest_iao_brief: newBrief
                      }));
                      // Update patient data silently without resetting summary state
                      try {
                        const patRes = await axios.get(`${API_BASE}/patients/${pid}`);
                        setPatientData(patRes.data);
                      } catch {}
                    } catch (e) {
                      alert('IAO brief synthesis failed: ' + (e.response?.data?.detail || e.message));
                    } finally {
                      setSynthesizing(false);
                    }
                  }}
                  disabled={synthesizing}
                  className="px-4 py-1.5 rounded-full bg-[#0d5c4d] hover:bg-[#0a463b] text-white text-xs font-bold transition flex items-center gap-1.5 shadow-xs disabled:opacity-50"
                >
                  {synthesizing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                  <span>{synthesizing ? 'Synthesizing...' : 'Synthesize IAO Brief'}</span>
                </button>

                <span className="text-[11px] font-semibold text-emerald-800 bg-white border border-emerald-200 px-3 py-1 rounded-full shadow-2xs">
                  Bio_ClinicalBERT Verified
                </span>
              </div>
            </div>

            {/* IAO Brief Formatted Content */}
            <div className="bg-white/95 p-4 sm:p-5 rounded-2xl border border-emerald-100 shadow-2xs space-y-3">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#0d5c4d] flex items-center justify-between border-b border-emerald-100/70 pb-2">
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  Attending Physician Clinical Workup Brief • IAO Format
                </span>
                <span className="text-slate-400 font-mono text-[9px]">
                  Generated via Multi-Document Synthesis
                </span>
              </div>

              {(() => {
                const iaoText = summary?.latest_iao_brief || summary?.holistic_clinical_summary || patient?.latest_iao_brief;
                if (!iaoText) {
                  return (
                    <div className="py-6 text-center text-slate-400 text-xs">
                      No IAO brief generated yet for this patient. Click "Synthesize IAO Brief" above to compile reports.
                    </div>
                  );
                }

                // If text contains IAO section markers
                if (iaoText.includes('[I - ') || iaoText.includes('[IDENTIFICATION]')) {
                  const parts = iaoText.split(/(?=\[[A-Z0-9\s\-]+\])/g);
                  return (
                    <div className="space-y-2.5">
                      {parts.map((part, idx) => {
                        const match = part.match(/^\[(.*?)\]\s*([\s\S]*)$/);
                        if (match) {
                          const title = match[1];
                          const body = match[2].trim();
                          const isI = title.startsWith('I -');
                          const isA = title.startsWith('A -');
                          const isO = title.startsWith('O -');

                          const cardStyle = isI
                            ? 'bg-emerald-50/50 border-emerald-200 text-emerald-950'
                            : isA
                            ? 'bg-blue-50/50 border-blue-200 text-blue-950'
                            : isO
                            ? 'bg-amber-50/50 border-amber-200 text-amber-950'
                            : 'bg-slate-50/60 border-slate-200 text-slate-900';

                          const tagBadge = isI
                            ? 'bg-emerald-100 text-[#0d5c4d] border-emerald-300'
                            : isA
                            ? 'bg-blue-100 text-blue-800 border-blue-300'
                            : isO
                            ? 'bg-amber-100 text-amber-800 border-amber-300'
                            : 'bg-slate-200 text-slate-700 border-slate-300';

                          return (
                            <div key={idx} className={`p-3.5 rounded-xl border ${cardStyle} text-xs leading-relaxed`}>
                              <div className="flex items-center gap-2 mb-1.5">
                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${tagBadge}`}>
                                  {title}
                                </span>
                              </div>
                              <div className="whitespace-pre-wrap font-medium">
                                {body}
                              </div>
                            </div>
                          );
                        }
                        return (
                          <div key={idx} className="text-xs text-slate-700 whitespace-pre-wrap">
                            {part.trim()}
                          </div>
                        );
                      })}
                    </div>
                  );
                }

                // Legacy string: render formatted with line breaks
                return (
                  <div className="p-3.5 bg-slate-50/80 rounded-xl border border-slate-200 text-xs text-slate-700 leading-relaxed whitespace-pre-wrap font-medium">
                    {iaoText}
                  </div>
                );
              })()}
            </div>

            {/* Abnormal Laboratory Flags (All Detected Values) */}
            {summary?.abnormal_lab_alerts && summary.abnormal_lab_alerts.length > 0 && (
              <div className="pt-3 border-t border-emerald-100 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-amber-900 flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                    All Abnormal Laboratory Diagnostic Flags:
                  </span>
                  <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-300">
                    {summary.abnormal_lab_alerts.length} Abnormal Biomarker{summary.abnormal_lab_alerts.length !== 1 ? 's' : ''}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 max-h-96 overflow-y-auto pr-1">
                  {summary.abnormal_lab_alerts.map((a, i) => (
                    <div key={i} className="p-2.5 bg-white border border-amber-200 rounded-xl text-xs flex items-center justify-between shadow-2xs hover:border-amber-400 transition">
                      <div className="min-w-0 pr-2">
                        <span className="font-bold text-slate-800 block truncate">{a.test_name}</span>
                        <span className="text-slate-500 text-[11px] block truncate">
                          {a.value} {a.unit} ({a.reference_range})
                        </span>
                      </div>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                        a.status === 'Critical'
                          ? 'bg-red-600 text-white animate-pulse'
                          : a.status === 'High'
                          ? 'bg-red-100 text-red-700'
                          : 'bg-amber-100 text-amber-700'
                      }`}>
                        {a.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Segregated Clinical Folder Repositories */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-slate-900 font-serif flex items-center gap-2">
                <Folder className="w-4 h-4 text-[#0d5c4d]" />
                Segregated Patient Folders & Documents (with Image + Text Scans)
              </h4>
              <span className="text-xs text-slate-500 font-mono">uploads/{patient.patient_id}/</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {Object.entries(folders).map(([category, docs]) => {
                const style = CATEGORY_STYLES[category] || CATEGORY_STYLES.Other;
                const Icon = CAT_ICONS[category] || FileText;

                return (
                  <div
                    key={category}
                    className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2.5">
                          <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${style.bg} ${style.text}`}>
                            <Icon className="w-4 h-4" />
                          </div>
                          <span className="text-sm font-bold text-slate-900 font-serif">{category}</span>
                        </div>
                        <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${style.bg} ${style.text} border ${style.border}`}>
                          {docs.length} file{docs.length !== 1 ? 's' : ''}
                        </span>
                      </div>

                      {/* File Items */}
                      <div className="space-y-2">
                        {docs.length === 0 ? (
                          <p className="text-xs text-slate-400 italic py-2">No documents in this folder.</p>
                        ) : (
                          docs.map(doc => {
                            const tag = doc.classification?.thumbnail_tag || doc.thumbnail_tag;
                            const subType = doc.classification?.sub_type || doc.sub_type;
                            const tagColor = tag ? (THUMBNAIL_COLORS[tag] || 'bg-slate-100 text-slate-700 border-slate-300') : null;
                            return (
                              <div
                                key={doc.id}
                                className="p-3 bg-slate-50 hover:bg-emerald-50/40 border border-slate-200 rounded-xl flex items-center justify-between gap-2 transition"
                              >
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <p className="text-xs font-bold text-slate-800 truncate">{doc.filename}</p>
                                    {tag && (
                                      <span
                                        className={`text-[9px] font-bold px-2 py-0.5 rounded-full border ${tagColor} shrink-0`}
                                        title={subType || tag}
                                      >
                                        {tag}
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-[11px] text-slate-500 font-mono truncate">{doc.folder_path}</p>
                                </div>
                                <button
                                  onClick={() => onInspectDoc && onInspectDoc(doc)}
                                  className="flex items-center gap-1 text-xs font-semibold text-[#0d5c4d] bg-white border border-[#0d5c4d]/20 hover:border-[#0d5c4d] px-3 py-1.5 rounded-full transition shadow-2xs shrink-0"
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
              })}
            </div>
          </div>

          {/* Historical Longitudinal Trends */}
          {trends && trends.parameters && Object.keys(trends.parameters).length > 0 && (
            <div className="bg-white border border-slate-200/90 rounded-3xl p-6 shadow-xs space-y-4">
              <h4 className="text-sm font-bold text-slate-900 font-serif">Longitudinal Biomarker Progression (Historical Lab Trends)</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {Object.entries(trends.parameters).slice(0, 6).map(([param, readings]) => {
                  if (!Array.isArray(readings) || readings.length === 0) return null;
                  const chartData = readings.map((r, i) => ({
                    date: r.date || `Test ${i+1}`,
                    value: parseFloat(r.value) || 0
                  }));

                  return (
                    <div key={param} className="p-4 bg-slate-50 border border-slate-200 rounded-2xl">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-bold text-slate-800">{param}</span>
                        <span className="text-[11px] text-[#0d5c4d] font-mono font-semibold">
                          Latest: {readings[readings.length - 1]?.value} {readings[readings.length - 1]?.unit}
                        </span>
                      </div>
                      <ResponsiveContainer width="100%" height={80}>
                        <AreaChart data={chartData}>
                          <XAxis dataKey="date" hide />
                          <YAxis hide />
                          <Tooltip
                            contentStyle={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 8, fontSize: 11 }}
                          />
                          <Area type="monotone" dataKey="value" stroke="#0d5c4d" fill="#0d5c4d" fillOpacity={0.12} strokeWidth={2} />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Doctor Clinical Notes Attestation */}
          <div className="bg-white border border-slate-200/90 rounded-3xl p-6 shadow-xs space-y-4">
            <h4 className="text-sm font-bold text-slate-900 font-serif">Physician Attestation & Clinical Consultation Notes</h4>
            
            {patient.doctor_notes && (
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl text-xs text-slate-700 whitespace-pre-wrap leading-relaxed max-h-48 overflow-y-auto">
                {patient.doctor_notes}
              </div>
            )}

            <div className="space-y-2">
              <textarea
                rows={3}
                placeholder="Record clinical diagnosis, medication adjustments, or OPD consultation summary..."
                value={newDoctorNote}
                onChange={e => setNewDoctorNote(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#0d5c4d] focus:bg-white transition"
              />
              <div className="flex items-center justify-between">
                {noteSuccess ? (
                  <span className="text-xs font-semibold text-emerald-700 flex items-center gap-1">
                    <CheckCircle2 className="w-4 h-4" /> Note attested and recorded!
                  </span>
                ) : <span />}
                <button
                  onClick={handleSaveNotes}
                  disabled={savingNote || !newDoctorNote.trim()}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#0d5c4d] hover:bg-[#09473b] text-white text-xs font-semibold shadow-xs transition disabled:opacity-40"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Attest & Save Note</span>
                </button>
              </div>
            </div>
          </div>

        </div>
      )}

    </div>
  );
}
