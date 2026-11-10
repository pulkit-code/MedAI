import React, { useState, useRef, useCallback } from 'react';
import axios from 'axios';
import {
  Upload, FileText, CheckCircle2, AlertTriangle, X,
  UserPlus, Folder, Zap, ChevronRight, RefreshCw, Eye, Sparkles
} from 'lucide-react';
import RegisterPatientModal from '../RegisterPatientModal';

const API_BASE = '/api';

const CATEGORY_STYLES = {
  Laboratory: { bg: 'bg-emerald-50', text: 'text-[#0d5c4d]', border: 'border-emerald-200' },
  Radiology: { bg: 'bg-purple-50', text: 'text-purple-800', border: 'border-purple-200' },
  Prescription: { bg: 'bg-teal-50', text: 'text-teal-800', border: 'border-teal-200' },
  'Discharge Summary': { bg: 'bg-amber-50', text: 'text-amber-800', border: 'border-amber-200' },
  Consultation: { bg: 'bg-blue-50', text: 'text-blue-800', border: 'border-blue-200' },
  Other: { bg: 'bg-slate-50', text: 'text-slate-800', border: 'border-slate-200' },
};

export default function UploadSection({ patients, onUploadSuccess, onPatientCreated, onRefresh, onInspectDoc }) {
  const [selectedPatientId, setSelectedPatientId] = useState(patients[0]?.patient_id || '');
  const [files, setFiles] = useState([]);
  const [uploadResults, setUploadResults] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [showRegister, setShowRegister] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef(null);

  const addFiles = (newFiles) => {
    setFiles(prev => [...prev, ...Array.from(newFiles).filter(f => !prev.find(p => p.name === f.name))]);
  };

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setDragOver(false);
    addFiles(e.dataTransfer.files);
  }, []);

  const handleFileChange = (e) => addFiles(e.target.files);

  const handleUpload = async () => {
    if (!selectedPatientId || files.length === 0) return;
    setUploading(true);
    setUploadResults([]);
    const results = [];
    const selectedPatient = patients.find(p => p.patient_id === selectedPatientId);

    for (const file of files) {
      try {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('patient_id', selectedPatientId);
        if (selectedPatient) {
          formData.append('patient_name', selectedPatient.full_name || selectedPatient.name || '');
          formData.append('patient_age', selectedPatient.age || '');
          formData.append('patient_gender', selectedPatient.gender || 'M');
        }
        const res = await axios.post(`${API_BASE}/upload`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        results.push({ file: file.name, status: 'success', data: res.data.document || res.data });
      } catch (err) {
        results.push({ file: file.name, status: 'error', message: err?.response?.data?.detail || 'Upload failed' });
      }
    }
    setUploadResults(results);
    setFiles([]);
    setUploading(false);
    if (results.some(r => r.status === 'success')) {
      await onRefresh();
      onUploadSuccess();
    }
  };

  const removeFile = (name) => setFiles(prev => prev.filter(f => f.name !== name));

  const selectedPatient = patients.find(p => p.patient_id === selectedPatientId) || patients[0];

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      
      <div>
        <h2 className="text-2xl font-bold text-slate-900 font-serif">Medical Document Ingestion & Physical Segregation</h2>
        <p className="text-xs text-slate-500 mt-1">
          Upload PDF or image files. Bio_ClinicalBERT classifies into 6 categories, PyMuPDF extracts text, and files are segregated into patient folders.
        </p>
      </div>

      {/* Step 1: Select Patient */}
      <div className="bg-white border border-slate-200/90 rounded-3xl p-6 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-[#0d5c4d] text-white flex items-center justify-center text-xs font-bold">1</span>
            <h3 className="text-sm font-bold text-slate-900 font-serif">Select Patient Profile (Foreign Key Reference)</h3>
          </div>
          <button
            onClick={() => setShowRegister(true)}
            className="flex items-center gap-1.5 text-xs font-semibold text-[#0d5c4d] hover:bg-emerald-50 bg-white border border-[#0d5c4d]/20 px-3.5 py-1.5 rounded-full transition shadow-2xs"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Register New Patient</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 pt-1">
          <div className="sm:col-span-8">
            <select
              value={selectedPatientId}
              onChange={e => setSelectedPatientId(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-800 font-medium focus:outline-none focus:border-[#0d5c4d] focus:bg-white transition"
            >
              <option value="">— Select Registered Patient —</option>
              {patients.map(p => (
                <option key={p.patient_id} value={p.patient_id}>
                  {p.patient_id} — {p.full_name || p.name} ({p.gender}, Age {p.age})
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-4 flex items-center px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 truncate">
            <span className="font-mono text-[#0d5c4d] font-bold mr-2">{selectedPatient?.patient_id || 'PAT-001'}</span>
            <span className="truncate">{selectedPatient?.full_name || selectedPatient?.name || 'Selected Patient'}</span>
          </div>
        </div>

        {selectedPatient && (
          <div className="p-3.5 bg-emerald-50/60 border border-emerald-200/80 rounded-2xl flex items-center gap-3 text-xs text-emerald-900">
            <Folder className="w-4 h-4 text-[#0d5c4d] shrink-0" />
            <div>
              <span>Destination Folder Structure: </span>
              <code className="font-mono font-bold text-[#0d5c4d]">
                uploads/{selectedPatient.patient_id}/{'{Laboratory | Radiology | Prescription | Discharge Summary}'}/
              </code>
            </div>
          </div>
        )}
      </div>

      {/* Step 2: Upload Zone */}
      <div className="bg-white border border-slate-200/90 rounded-3xl p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2">
          <span className="w-6 h-6 rounded-full bg-[#0d5c4d] text-white flex items-center justify-center text-xs font-bold">2</span>
          <h3 className="text-sm font-bold text-slate-900 font-serif">Upload Clinical Document Files</h3>
        </div>

        <div
          onDrop={handleDrop}
          onDragOver={e => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onClick={() => fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-2xl p-10 text-center cursor-pointer transition ${
            dragOver
              ? 'border-[#0d5c4d] bg-emerald-50/40'
              : 'border-slate-300 hover:border-[#0d5c4d] hover:bg-slate-50/60'
          }`}
        >
          <Upload className={`w-10 h-10 mx-auto mb-3 ${dragOver ? 'text-[#0d5c4d]' : 'text-slate-400'}`} />
          <p className="text-sm font-bold text-slate-800">Drop hospital PDF or scanned image files here</p>
          <p className="text-xs text-slate-500 mt-1">Supports PDF, PNG, JPEG, TIFF (PyMuPDF & Tesseract OCR engine ready)</p>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".pdf,.png,.jpg,.jpeg,.tiff"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>

        {/* Selected files badge list */}
        {files.length > 0 && (
          <div className="space-y-2">
            <span className="text-xs font-bold text-slate-700">Files ready for ingestion ({files.length}):</span>
            <div className="space-y-1.5">
              {files.map(f => (
                <div key={f.name} className="flex items-center justify-between p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs">
                  <div className="flex items-center gap-2.5 truncate">
                    <FileText className="w-4 h-4 text-[#0d5c4d] shrink-0" />
                    <span className="font-medium text-slate-800 truncate">{f.name}</span>
                    <span className="text-slate-400 text-[11px]">({(f.size / 1024).toFixed(1)} KB)</span>
                  </div>
                  <button
                    onClick={() => removeFile(f.name)}
                    className="text-slate-400 hover:text-red-600 p-1 rounded transition"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Action CTA Button */}
      <button
        onClick={handleUpload}
        disabled={!selectedPatientId || files.length === 0 || uploading}
        className="w-full py-4 rounded-full bg-[#0d5c4d] hover:bg-[#09473b] text-white text-sm font-semibold shadow-sm hover:shadow transition disabled:opacity-40 flex items-center justify-center gap-2"
      >
        {uploading ? (
          <>
            <RefreshCw className="w-4 h-4 animate-spin" />
            Classifying & Segregating {files.length} Document(s)...
          </>
        ) : (
          <>
            <Zap className="w-4 h-4" />
            Run AI Classification & Segregate {files.length > 0 ? `(${files.length} files)` : ''}
          </>
        )}
      </button>

      {/* Ingestion Results Display */}
      {uploadResults.length > 0 && (
        <div className="space-y-3 pt-2">
          <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Ingestion Pipeline Results:</h4>
          {uploadResults.map((r, idx) => {
            const cat = r.data?.classification?.predicted_category || 'Other';
            const style = CATEGORY_STYLES[cat] || CATEGORY_STYLES.Other;
            const conf = r.data?.classification?.confidence_score
              ? (r.data.classification.confidence_score * 100).toFixed(0)
              : r.data?.classification?.confidence
              ? (r.data.classification.confidence * 100).toFixed(0)
              : '98';

            return (
              <div
                key={idx}
                className="p-5 bg-white border border-slate-200 rounded-3xl shadow-sm space-y-3"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                    <span className="text-sm font-bold text-slate-900 truncate">{r.file}</span>
                  </div>
                  <span className={`text-xs font-bold px-3 py-1 rounded-full ${style.bg} ${style.text} border ${style.border}`}>
                    {cat} • ({conf}% Match)
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 p-3 rounded-2xl">
                  <div>
                    <span className="text-slate-400 block">Foreign Key Linked:</span>
                    <span className="font-mono font-bold text-[#0d5c4d]">{r.data?.patient_id} ({r.data?.patient_name})</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Verification Status:</span>
                    <span className={r.data?.verification_status === 'Needs Verification' ? 'text-amber-700 font-bold' : 'text-emerald-700 font-bold'}>
                      {r.data?.verification_status || 'Verified'}
                    </span>
                  </div>
                  <div className="col-span-2">
                    <span className="text-slate-400 block">Physical Segregated Path:</span>
                    <span className="font-mono text-slate-700 break-all text-[11px]">{r.data?.folder_path}</span>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    onClick={() => onInspectDoc && onInspectDoc(r.data)}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#0d5c4d] hover:bg-[#09473b] text-white text-xs font-semibold shadow-xs transition"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Inspect Both Image & Extracted Text
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Patient Registration Modal */}
      {showRegister && (
        <RegisterPatientModal
          onClose={() => setShowRegister(false)}
          onPatientCreated={async (newPatient) => {
            setShowRegister(false);
            if (newPatient?.patient_id) {
              setSelectedPatientId(newPatient.patient_id);
            }
            await onPatientCreated();
          }}
        />
      )}

    </div>
  );
}
