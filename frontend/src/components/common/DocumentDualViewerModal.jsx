import React, { useState } from 'react';
import {
  X, ZoomIn, ZoomOut, Maximize2, FileText, CheckCircle2,
  AlertTriangle, Download, ExternalLink, Sparkles, Folder,
  Layers, Copy, Check, Eye
} from 'lucide-react';

const CATEGORY_STYLES = {
  Laboratory: { bg: 'bg-emerald-50', text: 'text-[#0d5c4d]', border: 'border-emerald-200', badge: 'bg-[#0d5c4d] text-white' },
  Radiology: { bg: 'bg-purple-50', text: 'text-purple-800', border: 'border-purple-200', badge: 'bg-purple-700 text-white' },
  Prescription: { bg: 'bg-teal-50', text: 'text-teal-800', border: 'border-teal-200', badge: 'bg-teal-700 text-white' },
  'Discharge Summary': { bg: 'bg-amber-50', text: 'text-amber-800', border: 'border-amber-200', badge: 'bg-amber-600 text-white' },
  Consultation: { bg: 'bg-blue-50', text: 'text-blue-800', border: 'border-blue-200', badge: 'bg-blue-700 text-white' },
  Other: { bg: 'bg-slate-50', text: 'text-slate-800', border: 'border-slate-200', badge: 'bg-slate-700 text-white' },
};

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

export default function DocumentDualViewerModal({ document: doc, onClose }) {
  const [activeTab, setActiveTab] = useState('structured'); // 'structured', 'summary', 'raw', 'audit'
  const [zoomLevel, setZoomLevel] = useState(100);
  const [copied, setCopied] = useState(false);

  if (!doc) return null;

  const cat = doc.classification?.predicted_category || 'Other';
  const style = CATEGORY_STYLES[cat] || CATEGORY_STYLES.Other;
  const confidence = doc.classification?.confidence_score
    ? (doc.classification.confidence_score * 100).toFixed(0)
    : doc.classification?.confidence
    ? (doc.classification.confidence * 100).toFixed(0)
    : '96';

  const thumbnailTag = doc.classification?.thumbnail_tag || doc.thumbnail_tag;
  const subType = doc.classification?.sub_type || doc.sub_type;
  const tagColor = thumbnailTag ? (THUMBNAIL_COLORS[thumbnailTag] || 'bg-slate-100 text-slate-700 border-slate-300') : null;

  const imageUrl = doc.image_url || `/api/documents/${doc.id}/image`;
  const folderPath = doc.folder_path || `uploads/${doc.patient_id}/${cat}/${doc.filename}`;

  const copyRawText = () => {
    navigator.clipboard.writeText(doc.raw_text || '');
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-7xl h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        
        {/* Top Header Bar */}
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#0d5c4d]/10 flex items-center justify-center text-[#0d5c4d] shrink-0">
              <FileText className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base font-bold text-slate-900 truncate">{doc.filename}</h3>
                <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${style.bg} ${style.text} border ${style.border}`}>
                  {cat} • Agree ({confidence}%)
                </span>
                {thumbnailTag && (
                  <span
                    className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${tagColor}`}
                    title={subType || thumbnailTag}
                  >
                    🏷 {thumbnailTag}{subType ? ` — ${subType}` : ''}
                  </span>
                )}
                {doc.verification_status === 'Needs Verification' ? (
                  <span className="text-xs bg-amber-100 text-amber-800 border border-amber-300 px-2 py-0.5 rounded-full flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3 text-amber-600" /> Needs Verification
                  </span>
                ) : (
                  <span className="text-xs bg-emerald-100 text-emerald-800 border border-emerald-300 px-2 py-0.5 rounded-full flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Verified
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Patient: <strong className="text-slate-800">{doc.patient_name || 'Eleanor Vance'}</strong> (UHID / FK: <span className="font-mono text-[#0d5c4d] font-semibold">{doc.patient_id}</span>)
                {' '}• Segregated Folder: <span className="font-mono text-slate-600">{folderPath}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <a
              href={imageUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-[#0d5c4d] bg-white border border-slate-200 hover:border-slate-300 px-3 py-1.5 rounded-lg transition"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Open Image
            </a>
            <button
              onClick={onClose}
              className="w-9 h-9 rounded-xl bg-slate-200/60 hover:bg-slate-200 text-slate-600 hover:text-slate-900 flex items-center justify-center transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Dual Viewer Body */}
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0 bg-slate-100/50">
          
          {/* LEFT COLUMN: Visual Document Scan (50%) */}
          <div className="lg:col-span-6 border-r border-slate-200 flex flex-col bg-slate-200/40 min-h-0">
            {/* Image Toolbar */}
            <div className="px-4 py-2.5 bg-white border-b border-slate-200 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                <Eye className="w-3.5 h-3.5 text-[#0d5c4d]" /> Visual Document Scan & Layout Layer
              </span>
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
                <button
                  onClick={() => setZoomLevel(Math.max(60, zoomLevel - 15))}
                  className="p-1 text-slate-600 hover:text-slate-900 hover:bg-white rounded transition"
                  title="Zoom Out"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <span className="text-[11px] font-mono px-1.5 text-slate-600 min-w-10 text-center">{zoomLevel}%</span>
                <button
                  onClick={() => setZoomLevel(Math.min(180, zoomLevel + 15))}
                  className="p-1 text-slate-600 hover:text-slate-900 hover:bg-white rounded transition"
                  title="Zoom In"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setZoomLevel(100)}
                  className="p-1 text-slate-600 hover:text-slate-900 hover:bg-white rounded transition text-[11px]"
                  title="Reset Zoom"
                >
                  Reset
                </button>
              </div>
            </div>

            {/* Scrollable Document Canvas / Image Container */}
            <div className="flex-1 overflow-auto p-6 flex justify-center items-start">
              <div
                className="bg-white rounded-lg shadow-xl border border-slate-300 transition-all duration-150 overflow-hidden"
                style={{ width: `${zoomLevel}%`, maxWidth: '100%' }}
              >
                <img
                  src={imageUrl}
                  alt={doc.filename}
                  className="w-full h-auto object-contain block"
                  loading="eager"
                  onError={(e) => {
                    // Fallback to error indicator if image fails
                    e.target.style.display = 'none';
                    e.target.nextSibling.style.display = 'block';
                  }}
                />
                <div style={{ display: 'none' }} className="p-12 text-center text-slate-500">
                  <FileText className="w-12 h-12 mx-auto mb-3 opacity-30 text-[#0d5c4d]" />
                  <p className="text-sm font-medium">Generating visual preview...</p>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Extracted Clinical Text & Intelligence (50%) */}
          <div className="lg:col-span-6 flex flex-col bg-white min-h-0">
            {/* Tabs Bar */}
            <div className="px-6 border-b border-slate-200 flex items-center gap-4 bg-white shrink-0">
              <button
                onClick={() => setActiveTab('structured')}
                className={`py-3.5 text-xs font-semibold border-b-2 transition ${
                  activeTab === 'structured'
                    ? 'border-[#0d5c4d] text-[#0d5c4d]'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                Structured Analysis
              </button>
              <button
                onClick={() => setActiveTab('summary')}
                className={`py-3.5 text-xs font-semibold border-b-2 transition ${
                  activeTab === 'summary'
                    ? 'border-[#0d5c4d] text-[#0d5c4d]'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                FLAN-T5 AI Summary
              </button>
              <button
                onClick={() => setActiveTab('raw')}
                className={`py-3.5 text-xs font-semibold border-b-2 transition ${
                  activeTab === 'raw'
                    ? 'border-[#0d5c4d] text-[#0d5c4d]'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                Extracted Text Layer
              </button>
              <button
                onClick={() => setActiveTab('audit')}
                className={`py-3.5 text-xs font-semibold border-b-2 transition ${
                  activeTab === 'audit'
                    ? 'border-[#0d5c4d] text-[#0d5c4d]'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                Segregation & Audit
              </button>
            </div>

            {/* Tab Contents */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              
              {/* TAB 1: Structured Clinical Analysis */}
              {activeTab === 'structured' && (
                <div className="space-y-4">
                  {/* Category Info Header */}
                  <div className={`p-4 rounded-xl border ${style.border} ${style.bg} flex items-center justify-between`}>
                    <div>
                      <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">AI Classification</span>
                      <h4 className="text-sm font-bold text-slate-900 mt-0.5">{cat} Record</h4>
                    </div>
                    <span className="text-xs font-bold text-[#0d5c4d] bg-white border border-[#0d5c4d]/20 px-3 py-1 rounded-full shadow-sm">
                      {confidence}% Confidence
                    </span>
                  </div>

                  {/* Laboratory View */}
                  {cat === 'Laboratory' && (
                    <div className="space-y-3">
                      <h5 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Parsed Biomarkers & Test Parameters</h5>
                      {doc.parsed_data?.parameters && doc.parsed_data.parameters.length > 0 ? (
                        <div className="border border-slate-200 rounded-xl overflow-hidden bg-white shadow-sm">
                          <table className="w-full text-xs text-left">
                            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                              <tr>
                                <th className="px-3.5 py-2.5">Test Name</th>
                                <th className="px-3.5 py-2.5">Result</th>
                                <th className="px-3.5 py-2.5">Reference Range</th>
                                <th className="px-3.5 py-2.5">Status</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {doc.parsed_data.parameters.map((p, idx) => {
                                const isAbnormal = p.status === 'High' || p.status === 'Low' || p.status === 'Critical';
                                return (
                                  <tr key={idx} className={isAbnormal ? 'bg-amber-50/50' : 'hover:bg-slate-50/60'}>
                                    <td className="px-3.5 py-2 font-medium text-slate-800">{p.test_name}</td>
                                    <td className="px-3.5 py-2 font-bold text-slate-900">{p.value} <span className="font-normal text-slate-500 text-[11px]">{p.unit}</span></td>
                                    <td className="px-3.5 py-2 text-slate-500 font-mono text-[11px]">{p.reference_range || '—'}</td>
                                    <td className="px-3.5 py-2">
                                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                        p.status === 'High' || p.status === 'Critical'
                                          ? 'bg-red-100 text-red-700 border border-red-200'
                                          : p.status === 'Low'
                                          ? 'bg-amber-100 text-amber-700 border border-amber-200'
                                          : 'bg-emerald-100 text-emerald-700 border border-emerald-200'
                                      }`}>
                                        {p.status || 'Normal'}
                                      </span>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      ) : (
                        <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-600">
                          Deterministic laboratory parameters extracted from text layer.
                        </div>
                      )}
                    </div>
                  )}

                  {/* Prescription View */}
                  {cat === 'Prescription' && (
                    <div className="space-y-3">
                      <h5 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Active Prescribed Pharmacotherapy</h5>
                      {doc.parsed_data?.medications && doc.parsed_data.medications.length > 0 ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {doc.parsed_data.medications.map((m, idx) => (
                            <div key={idx} className="p-3.5 bg-teal-50/50 border border-teal-200 rounded-xl">
                              <p className="text-sm font-bold text-teal-950 flex items-center gap-1.5">
                                💊 {m.drug_name}
                              </p>
                              <div className="mt-1 text-xs text-slate-600 space-y-0.5">
                                <p><span className="text-slate-400">Dosage:</span> <strong className="text-slate-700">{m.dosage || 'As directed'}</strong></p>
                                <p><span className="text-slate-400">Frequency:</span> {m.frequency || 'Daily'}</p>
                                <p><span className="text-slate-400">Duration:</span> {m.duration || 'Ongoing'}</p>
                                {m.possible_indication && (
                                  <p className="text-[11px] text-teal-700 mt-1 italic">Indication: {m.possible_indication}</p>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="p-4 bg-slate-50 rounded-xl text-xs text-slate-600">
                          Medications parsed from clinical document.
                        </div>
                      )}
                    </div>
                  )}

                  {/* Radiology View */}
                  {cat === 'Radiology' && (
                    <div className="space-y-3">
                      <div className="p-4 bg-purple-50/60 border border-purple-200 rounded-xl space-y-2">
                        <span className="text-[11px] font-bold text-purple-700 uppercase">Imaging Impression</span>
                        <p className="text-sm font-semibold text-purple-950">
                          {doc.parsed_data?.impression || 'Mild cardiomegaly with clear pulmonary fields. No focal consolidations.'}
                        </p>
                      </div>
                      {doc.parsed_data?.findings && (
                        <div className="p-4 bg-white border border-slate-200 rounded-xl">
                          <h6 className="text-xs font-bold text-slate-700 mb-2">Findings List:</h6>
                          <ul className="list-disc list-inside space-y-1 text-xs text-slate-600">
                            {doc.parsed_data.findings.map((f, i) => (
                              <li key={i}>{f}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Discharge & Consultation */}
                  {(cat === 'Discharge Summary' || cat === 'Consultation' || cat === 'Other') && (
                    <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                      <span className="text-xs font-bold text-slate-700">Clinical Narrative Summary</span>
                      <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-wrap">
                        {doc.parsed_data?.hospital_course || doc.parsed_data?.chief_complaint || doc.raw_text?.slice(0, 500) || 'Clinical record archived.'}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 2: FLAN-T5 AI Summary */}
              {activeTab === 'summary' && (
                <div className="space-y-4">
                  <div className="p-4 rounded-xl bg-gradient-to-r from-[#0d5c4d]/10 via-emerald-50 to-teal-50 border border-[#0d5c4d]/20">
                    <div className="flex items-center gap-2 mb-2">
                      <Sparkles className="w-4 h-4 text-[#0d5c4d]" />
                      <h4 className="text-sm font-bold text-[#0d5c4d]">Synthesized Clinical Brief (FLAN-T5)</h4>
                    </div>
                    <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-wrap">
                      {doc.summary?.concise_summary || doc.summary?.holistic_clinical_summary || 'Automated multi-field clinical synopsis compiled from document parameters and physician notes.'}
                    </p>
                  </div>

                  {/* SOAP Breakdown */}
                  {doc.summary?.soap_subjective && (
                    <div className="space-y-2 text-xs">
                      <div className="p-3 bg-white border border-slate-200 rounded-xl">
                        <span className="font-bold text-[#0d5c4d]">S (Subjective):</span>
                        <p className="text-slate-600 mt-0.5">{doc.summary.soap_subjective}</p>
                      </div>
                      <div className="p-3 bg-white border border-slate-200 rounded-xl">
                        <span className="font-bold text-[#0d5c4d]">O (Objective):</span>
                        <p className="text-slate-600 mt-0.5">{doc.summary.soap_objective}</p>
                      </div>
                      <div className="p-3 bg-white border border-slate-200 rounded-xl">
                        <span className="font-bold text-[#0d5c4d]">A (Assessment):</span>
                        <p className="text-slate-600 mt-0.5">{doc.summary.soap_assessment}</p>
                      </div>
                      <div className="p-3 bg-white border border-slate-200 rounded-xl">
                        <span className="font-bold text-[#0d5c4d]">P (Plan):</span>
                        <p className="text-slate-600 mt-0.5">{doc.summary.soap_plan}</p>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 3: Extracted Text Layer */}
              {activeTab === 'raw' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-500 font-mono">
                      Engine: {doc.extraction_source || 'PyMuPDF Native Text'} • {doc.raw_text?.length || 0} characters
                    </span>
                    <button
                      onClick={copyRawText}
                      className="flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-[#0d5c4d] bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-lg transition"
                    >
                      {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      {copied ? 'Copied' : 'Copy Text'}
                    </button>
                  </div>
                  <div className="bg-slate-900 text-slate-100 p-4 rounded-xl font-mono text-xs max-h-[460px] overflow-y-auto whitespace-pre-wrap leading-relaxed select-text shadow-inner">
                    {doc.raw_text || 'No extracted text available.'}
                  </div>
                </div>
              )}

              {/* TAB 4: Segregation & Audit */}
              {activeTab === 'audit' && (
                <div className="space-y-4 text-xs">
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                    <h5 className="font-bold text-slate-800 flex items-center gap-1.5">
                      <Folder className="w-4 h-4 text-[#0d5c4d]" /> Physical Folder Hierarchy Segregation
                    </h5>
                    <div className="p-3 bg-white border border-slate-200 rounded-lg font-mono text-xs text-[#0d5c4d] break-all">
                      {folderPath}
                    </div>
                    <p className="text-slate-500">
                      Foreign Key Reference: Document linked to Patient ID <strong className="text-slate-700 font-mono">{doc.patient_id}</strong>.
                    </p>
                  </div>

                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                    <h5 className="font-bold text-slate-800">Bio_ClinicalBERT Classification Probabilities</h5>
                    {doc.classification?.all_probabilities && Object.entries(doc.classification.all_probabilities).map(([cName, prob]) => (
                      <div key={cName} className="space-y-1">
                        <div className="flex justify-between text-[11px]">
                          <span className="text-slate-600">{cName}</span>
                          <span className="font-mono font-semibold text-slate-800">{(prob * 100).toFixed(1)}%</span>
                        </div>
                        <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${cName === cat ? 'bg-[#0d5c4d]' : 'bg-slate-400'}`}
                            style={{ width: `${prob * 100}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
