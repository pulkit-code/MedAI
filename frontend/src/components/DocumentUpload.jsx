import React, { useState, useRef, useEffect } from 'react';
import { Upload, FileUp, Cpu, Check, AlertCircle, FileText, Loader2, UserPlus, Folder } from 'lucide-react';
import axios from 'axios';

const API_BASE = '/api';

export default function DocumentUpload({ onUploadSuccess, patients = [], onOpenRegisterModal }) {
  const [file, setFile] = useState(null);
  const [engine, setEngine] = useState('auto');
  const [patientId, setPatientId] = useState('PAT-001');
  const [patientName, setPatientName] = useState('Eleanor Vance');
  const [patientAge, setPatientAge] = useState(58);
  const [patientGender, setPatientGender] = useState('F');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (patients.length > 0 && !patients.find(p => p.patient_id === patientId)) {
      handlePatientSelect(patients[0].patient_id);
    }
  }, [patients]);

  const handlePatientSelect = (pid) => {
    setPatientId(pid);
    const p = patients.find(item => item.patient_id === pid);
    if (p) {
      setPatientName(p.full_name || p.name || 'Unknown');
      setPatientAge(p.age || 45);
      setPatientGender(p.gender || 'M');
    }
  };

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) {
      setErrorMsg('Please select a hospital document file to upload');
      return;
    }

    setIsUploading(true);
    setErrorMsg(null);
    setUploadResult(null);

    const formData = new FormData();
    formData.append('file', file);
    formData.append('preferred_engine', engine);
    formData.append('patient_id', patientId);
    formData.append('patient_name', patientName);
    formData.append('patient_age', patientAge.toString());
    formData.append('patient_gender', patientGender);
    formData.append('auto_classify', 'true');
    formData.append('auto_parse', 'true');
    formData.append('auto_summarize', 'true');

    try {
      const res = await axios.post(`${API_BASE}/upload`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setUploadResult(res.data.document);
      setFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      if (onUploadSuccess) {
        onUploadSuccess(res.data.document);
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.detail || 'Failed to process document. Please check server.');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="bg-slate-900/60 p-5 rounded-2xl border border-slate-800 shadow-md mb-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center space-x-2">
          <FileUp className="w-5 h-5 text-cyan-400" />
          <h2 className="text-base font-semibold text-white">Ingest & Segregate Hospital File</h2>
          <span className="text-xs text-slate-400">
            (Foreign-Key Linked to Patient ID)
          </span>
        </div>

        {onOpenRegisterModal && (
          <button
            type="button"
            onClick={onOpenRegisterModal}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-cyan-600/20 hover:bg-cyan-600/30 text-cyan-300 text-xs font-semibold border border-cyan-500/30 transition-all"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>+ Register New Patient ID</span>
          </button>
        )}
      </div>

      <form onSubmit={handleUpload}>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* File Drag and Drop Zone */}
          <div
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`lg:col-span-2 border-2 border-dashed rounded-xl p-6 flex flex-col items-center justify-center cursor-pointer transition-all ${
              dragActive
                ? 'border-cyan-400 bg-cyan-500/10'
                : file
                ? 'border-emerald-500/50 bg-emerald-500/5'
                : 'border-slate-700 hover:border-slate-600 bg-slate-950/40'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              onChange={handleFileChange}
              accept=".pdf,.png,.jpg,.jpeg,.tiff,.txt"
              className="hidden"
            />
            {file ? (
              <div className="flex flex-col items-center text-center">
                <div className="w-12 h-12 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center mb-2">
                  <Check className="w-6 h-6" />
                </div>
                <p className="text-sm font-medium text-white">{file.name}</p>
                <p className="text-xs text-slate-400 mt-1">
                  {(file.size / 1024).toFixed(1)} KB • Target: uploads/{patientId}/[Auto-Category]/
                </p>
                <span className="mt-2 text-xs text-cyan-400 underline">Click to choose a different file</span>
              </div>
            ) : (
              <div className="flex flex-col items-center text-center">
                <div className="w-12 h-12 rounded-xl bg-slate-800 text-slate-400 flex items-center justify-center mb-2">
                  <Upload className="w-6 h-6" />
                </div>
                <p className="text-sm font-medium text-slate-200">
                  Drag and drop hospital PDF or scanned image here
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  PyMuPDF native extraction or OCR • Auto-classified & segregated into patient folder
                </p>
                <button
                  type="button"
                  className="mt-3 px-3 py-1.5 rounded-lg bg-slate-800 text-xs text-slate-300 hover:bg-slate-700 font-medium border border-slate-700"
                >
                  Browse Files
                </button>
              </div>
            )}
          </div>

          {/* Patient Selection & Engine Metadata */}
          <div className="space-y-3.5 bg-slate-950/30 p-4 rounded-xl border border-slate-800/80">
            {/* Select Target Patient */}
            <div>
              <label className="block text-xs font-semibold text-cyan-400 mb-1 flex items-center justify-between">
                <span>Target Patient (Foreign Key)</span>
                <span className="font-mono text-[10px] text-slate-400">FK: {patientId}</span>
              </label>
              <select
                value={patientId}
                onChange={(e) => handlePatientSelect(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-cyan-500"
              >
                {patients.map((p) => (
                  <option key={p.patient_id} value={p.patient_id}>
                    {p.patient_id} - {p.full_name || p.name} ({p.age}y {p.gender})
                  </option>
                ))}
              </select>
            </div>

            {/* Ingestion Engine */}
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1 flex items-center space-x-1">
                <Cpu className="w-3.5 h-3.5 text-cyan-400" />
                <span>Text Extraction Engine</span>
              </label>
              <select
                value={engine}
                onChange={(e) => setEngine(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
              >
                <option value="auto">Auto-Detect (Smart PDF / OCR Routing)</option>
                <option value="pymupdf">PyMuPDF (High-Fidelity Native PDF)</option>
                <option value="ocr_only">Tesseract OCR (Scanned Image/PDF)</option>
                <option value="trocr">TrOCR (Handwritten Prescriptions)</option>
              </select>
            </div>

            {/* Folder Destination Preview */}
            <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 text-[11px] text-slate-400 flex items-center space-x-2">
              <Folder className="w-4 h-4 text-amber-400 flex-shrink-0" />
              <span className="truncate">
                Destination: <strong className="text-slate-200">uploads/{patientId}/[Category]/</strong>
              </span>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isUploading || !file}
              className="w-full mt-2 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-medium py-2 rounded-lg text-xs shadow-md shadow-cyan-600/20 transition-all disabled:opacity-50 flex items-center justify-center space-x-2"
            >
              {isUploading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Classifying & Segregating...</span>
                </>
              ) : (
                <>
                  <FileUp className="w-4 h-4" />
                  <span>Insert Document into Patient File</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Status Alerts */}
        {errorMsg && (
          <div className="mt-3 p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {uploadResult && (
          <div className="mt-3 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Check className="w-4 h-4 flex-shrink-0" />
              <span>
                Document classified as <strong>{uploadResult.classification?.predicted_category}</strong> and segregated into folder <code className="bg-emerald-950/60 px-1 py-0.5 rounded text-[11px]">{uploadResult.folder_path || `uploads/${patientId}/`}</code>.
              </span>
            </div>
            <span className="px-2 py-0.5 bg-emerald-500/20 rounded font-semibold text-[10px]">
              {uploadResult.verification_status}
            </span>
          </div>
        )}
      </form>
    </div>
  );
}
