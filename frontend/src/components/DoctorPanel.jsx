import React, { useState, useEffect } from 'react';
import {
  Search, Stethoscope, User, AlertTriangle, ShieldAlert,
  Folder, FileText, FlaskConical, ScanLine, Pill, ClipboardList,
  Activity, TrendingUp, CheckCircle2, ChevronRight, Save, Clock
} from 'lucide-react';
import axios from 'axios';
import HistoricalTrends from './HistoricalTrends';
import LaboratoryView from './LaboratoryView';
import PrescriptionView from './PrescriptionView';
import RadiologyView from './RadiologyView';
import DischargeView from './DischargeView';

const API_BASE = '/api';

const FOLDER_ICONS = {
  Laboratory: FlaskConical,
  Radiology: ScanLine,
  Prescription: Pill,
  'Discharge Summary': ClipboardList,
  Consultation: Stethoscope,
  Other: Folder
};

const FOLDER_COLORS = {
  Laboratory: 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10',
  Radiology: 'text-purple-400 border-purple-500/30 bg-purple-500/10',
  Prescription: 'text-cyan-400 border-cyan-500/30 bg-cyan-500/10',
  'Discharge Summary': 'text-amber-400 border-amber-500/30 bg-amber-500/10',
  Consultation: 'text-rose-400 border-rose-500/30 bg-rose-500/10',
  Other: 'text-slate-400 border-slate-500/30 bg-slate-500/10'
};

export default function DoctorPanel({ currentUser }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [patientsList, setPatientsList] = useState([]);
  const [selectedPatientId, setSelectedPatientId] = useState('PAT-001');
  const [patientSummary, setPatientSummary] = useState(null);
  const [activeFolderTab, setActiveFolderTab] = useState('Laboratory');
  const [selectedDocToInspect, setSelectedDocToInspect] = useState(null);
  const [doctorNoteInput, setDoctorNoteInput] = useState('');
  const [isSavingNote, setIsSavingNote] = useState(false);
  const [noteSuccess, setNoteSuccess] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    fetchPatients();
  }, []);

  useEffect(() => {
    if (selectedPatientId) {
      fetchPatientSummary(selectedPatientId);
    }
  }, [selectedPatientId]);

  const fetchPatients = async () => {
    try {
      const res = await axios.get(`${API_BASE}/patients`);
      setPatientsList(res.data);
      if (res.data.length > 0 && !selectedPatientId) {
        setSelectedPatientId(res.data[0].patient_id);
      }
    } catch (err) {
      console.error('Failed to fetch patients list:', err);
    }
  };

  const fetchPatientSummary = async (pid) => {
    setIsLoading(true);
    setSelectedDocToInspect(null);
    try {
      const res = await axios.get(`${API_BASE}/patients/${pid}/summary`);
      setPatientSummary(res.data);
      // Auto-select first folder that has documents
      const folders = res.data.folders || {};
      const firstNonEmpty = Object.keys(folders).find(k => folders[k]?.length > 0) || 'Laboratory';
      setActiveFolderTab(firstNonEmpty);
      if (folders[firstNonEmpty]?.length > 0) {
        setSelectedDocToInspect(folders[firstNonEmpty][0]);
      }
    } catch (err) {
      console.error('Failed to fetch patient doctor summary:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;

    const query = searchQuery.trim().toLowerCase();
    const found = patientsList.find(
      p => p.patient_id?.toLowerCase() === query ||
           p.full_name?.toLowerCase().includes(query) ||
           p.name?.toLowerCase().includes(query)
    );

    if (found) {
      setSelectedPatientId(found.patient_id);
    } else {
      // Try searching directly
      fetchPatientSummary(searchQuery.trim());
    }
  };

  const handleSaveDoctorNotes = async () => {
    if (!doctorNoteInput.trim() || !selectedPatientId) return;
    setIsSavingNote(true);
    setNoteSuccess(false);

    try {
      await axios.put(`${API_BASE}/patients/${selectedPatientId}/notes`, {
        doctor_notes: doctorNoteInput,
        doctor_name: currentUser?.full_name || 'Dr. Attending Physician'
      });
      setDoctorNoteInput('');
      setNoteSuccess(true);
      fetchPatientSummary(selectedPatientId);
      setTimeout(() => setNoteSuccess(false), 3000);
    } catch (err) {
      console.error('Failed to save doctor notes:', err);
    } finally {
      setIsSavingNote(false);
    }
  };

  const patient = patientSummary?.patient;
  const folders = patientSummary?.folders || {};
  const currentFolderFiles = folders[activeFolderTab] || [];
  const abnormalAlerts = patientSummary?.abnormal_lab_alerts || [];
  const activeMeds = patientSummary?.active_medications || [];

  return (
    <div className="space-y-6">
      {/* Search Bar & Patient Quick Switcher */}
      <div className="bg-slate-900/70 p-4 rounded-2xl border border-slate-800 shadow-md">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <form onSubmit={handleSearchSubmit} className="flex-1 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              placeholder="Search by Patient ID (e.g. PAT-001, PAT-2026-0001) or Patient Name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-950/70 border border-slate-700/80 rounded-xl pl-10 pr-24 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
            />
            <button
              type="submit"
              className="absolute right-1.5 top-1 px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-medium shadow-sm transition-all"
            >
              Search ID
            </button>
          </form>

          {/* Quick Select Buttons */}
          <div className="flex items-center space-x-2 overflow-x-auto pb-1 md:pb-0">
            <span className="text-[11px] text-slate-400 flex-shrink-0">Registered Patients:</span>
            {patientsList.map((p) => (
              <button
                key={p.patient_id}
                onClick={() => setSelectedPatientId(p.patient_id)}
                className={`px-3 py-1 rounded-lg text-xs font-mono transition-all flex-shrink-0 ${
                  selectedPatientId === p.patient_id
                    ? 'bg-blue-600 text-white font-bold shadow-md shadow-blue-500/20'
                    : 'bg-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                {p.patient_id} ({p.full_name || p.name})
              </button>
            ))}
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="py-20 text-center text-slate-500 text-sm">
          Loading comprehensive patient clinical file...
        </div>
      ) : patient ? (
        <div className="space-y-6">
          {/* Patient Demographic Snapshot Header */}
          <div className="bg-gradient-to-r from-slate-900 via-slate-900/90 to-blue-950/40 p-5 rounded-2xl border border-slate-800 shadow-md">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-start space-x-3.5">
                <div className="w-12 h-12 rounded-2xl bg-blue-500/10 text-blue-400 border border-blue-500/20 flex items-center justify-center font-mono font-bold text-base flex-shrink-0">
                  {patient.blood_group || 'O+'}
                </div>
                <div>
                  <div className="flex items-center space-x-2.5">
                    <h2 className="text-lg font-bold text-white tracking-tight">
                      {patient.full_name || patient.name}
                    </h2>
                    <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                      ID: {patient.patient_id}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">
                    Age: <strong className="text-slate-200">{patient.age}</strong> • Gender: <strong className="text-slate-200">{patient.gender}</strong> • Blood: <strong className="text-slate-200">{patient.blood_group}</strong> • Phone: <span className="font-mono">{patient.phone}</span>
                  </p>
                </div>
              </div>

              {/* Badges: Allergies & Chronic Conditions */}
              <div className="flex flex-wrap gap-2 items-center">
                {patient.allergies?.length > 0 && (
                  <div className="bg-rose-500/10 border border-rose-500/30 px-3 py-1 rounded-lg text-xs text-rose-300 flex items-center space-x-1.5">
                    <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />
                    <span>Allergies: {patient.allergies.join(', ')}</span>
                  </div>
                )}
                {patient.chronic_conditions?.length > 0 && (
                  <div className="bg-amber-500/10 border border-amber-500/30 px-3 py-1 rounded-lg text-xs text-amber-300 flex items-center space-x-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                    <span>Conditions: {patient.chronic_conditions.join(', ')}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* AI Holistic Multi-Document Clinical Summary */}
          <div className="bg-slate-900/80 p-5 rounded-2xl border border-slate-800 shadow-md space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Stethoscope className="w-5 h-5 text-cyan-400" />
                <h3 className="text-sm font-bold text-white">
                  Synthesized Holistic Clinical Summary (FLAN-T5 Clinical Pipeline)
                </h3>
              </div>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-blue-500/10 text-blue-300 border border-blue-500/20">
                Multi-Doc Longitudinal Synthesis
              </span>
            </div>

            <p className="text-xs text-slate-200 leading-relaxed bg-slate-950/60 p-4 rounded-xl border border-slate-800/80">
              {patientSummary.holistic_clinical_summary}
            </p>

            {/* Quick Summary Pill Badges */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              <div className="bg-slate-950/40 p-3 rounded-xl border border-slate-800 text-xs">
                <span className="text-[11px] text-slate-400 block mb-1">Abnormal Lab Markers</span>
                <span className="text-base font-bold text-amber-400">
                  {abnormalAlerts.length} Flagged
                </span>
                <p className="text-[10px] text-slate-500 truncate mt-0.5">
                  {abnormalAlerts.slice(0, 2).map(a => `${a.test_name}: ${a.value}`).join(', ') || 'All normal'}
                </p>
              </div>

              <div className="bg-slate-950/40 p-3 rounded-xl border border-slate-800 text-xs">
                <span className="text-[11px] text-slate-400 block mb-1">Active Prescribed Meds</span>
                <span className="text-base font-bold text-cyan-400">
                  {activeMeds.length} Regimens
                </span>
                <p className="text-[10px] text-slate-500 truncate mt-0.5">
                  {activeMeds.slice(0, 2).map(m => m.drug_name).join(', ') || 'None active'}
                </p>
              </div>

              <div className="bg-slate-950/40 p-3 rounded-xl border border-slate-800 text-xs">
                <span className="text-[11px] text-slate-400 block mb-1">Latest Imaging Impression</span>
                <span className="text-xs font-semibold text-purple-300 line-clamp-1">
                  {patientSummary.radiology_studies?.[0]?.impression || 'No recent scans'}
                </span>
                <p className="text-[10px] text-slate-500 mt-0.5">
                  {patientSummary.radiology_studies?.[0]?.modality || 'Diagnostic Imaging'}
                </p>
              </div>
            </div>
          </div>

          {/* Segregated Department Folders Explorer */}
          <div className="bg-slate-900/70 p-5 rounded-2xl border border-slate-800 shadow-md space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Folder className="w-5 h-5 text-amber-400" />
                <h3 className="text-sm font-bold text-white">
                  Patient Document Folders ({patientSummary.total_documents} Files Linked)
                </h3>
              </div>
              <span className="text-xs text-slate-400 font-mono">
                Root: uploads/{patient.patient_id}/
              </span>
            </div>

            {/* Folder Tabs */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              {Object.keys(folders).map((catName) => {
                const Icon = FOLDER_ICONS[catName] || Folder;
                const fileCount = folders[catName]?.length || 0;
                const isActive = activeFolderTab === catName;
                const color = FOLDER_COLORS[catName] || FOLDER_COLORS.Other;

                return (
                  <button
                    key={catName}
                    type="button"
                    onClick={() => {
                      setActiveFolderTab(catName);
                      if (folders[catName]?.length > 0) {
                        setSelectedDocToInspect(folders[catName][0]);
                      } else {
                        setSelectedDocToInspect(null);
                      }
                    }}
                    className={`p-3 rounded-xl border text-left transition-all flex flex-col justify-between ${
                      isActive
                        ? 'bg-slate-800 border-cyan-500 ring-1 ring-cyan-500/30 shadow-md'
                        : 'bg-slate-950/40 border-slate-800/80 hover:bg-slate-850'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <div className={`p-1.5 rounded-lg ${color}`}>
                        <Icon className="w-3.5 h-3.5" />
                      </div>
                      <span className="text-[11px] font-bold px-1.5 py-0.2 rounded bg-slate-800 text-slate-300">
                        {fileCount}
                      </span>
                    </div>
                    <span className="text-xs font-semibold text-white truncate">{catName}</span>
                    <span className="text-[10px] text-slate-500">
                      {fileCount === 1 ? '1 record' : `${fileCount} records`}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Files inside active folder */}
            <div className="pt-2">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-2">
                Files in {activeFolderTab} Folder:
              </span>

              {currentFolderFiles.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 mb-4">
                  {currentFolderFiles.map((doc) => {
                    const isSelected = selectedDocToInspect?.id === doc.id;
                    return (
                      <div
                        key={doc.id}
                        onClick={() => setSelectedDocToInspect(doc)}
                        className={`p-3 rounded-xl border cursor-pointer transition-all ${
                          isSelected
                            ? 'bg-slate-800 border-cyan-500 ring-1 ring-cyan-500/30'
                            : 'bg-slate-950/40 border-slate-800/80 hover:bg-slate-850'
                        }`}
                      >
                        <div className="flex items-center space-x-2">
                          <FileText className="w-4 h-4 text-cyan-400 flex-shrink-0" />
                          <h4 className="text-xs font-semibold text-white truncate">{doc.filename}</h4>
                        </div>
                        <p className="text-[10px] text-slate-400 mt-1">
                          {doc.upload_timestamp?.slice(0, 10)} • {(doc.file_size_bytes / 1024).toFixed(1)} KB
                        </p>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="p-4 bg-slate-950/30 rounded-xl border border-slate-800/60 text-xs text-slate-500 italic">
                  No documents currently in {activeFolderTab} folder for this patient.
                </div>
              )}

              {/* Inspected Document Detail Card */}
              {selectedDocToInspect && (
                <div className="bg-slate-950/70 p-4 rounded-xl border border-slate-800">
                  <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-800">
                    <h4 className="text-xs font-bold text-white">
                      Document Details: {selectedDocToInspect.filename}
                    </h4>
                    <span className="text-[10px] font-mono text-cyan-400 bg-cyan-950/50 px-2 py-0.5 rounded border border-cyan-900">
                      {selectedDocToInspect.classification?.predicted_category}
                    </span>
                  </div>

                  {activeFolderTab === 'Laboratory' && (
                    <LaboratoryView labData={selectedDocToInspect.parsed_data} />
                  )}
                  {activeFolderTab === 'Prescription' && (
                    <PrescriptionView rxData={selectedDocToInspect.parsed_data} />
                  )}
                  {activeFolderTab === 'Radiology' && (
                    <RadiologyView radData={selectedDocToInspect.parsed_data} />
                  )}
                  {(activeFolderTab === 'Discharge Summary' || activeFolderTab === 'Consultation') && (
                    <DischargeView dischargeData={selectedDocToInspect.parsed_data} category={activeFolderTab} />
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Longitudinal Recharts Trend Chart for this Patient */}
          <HistoricalTrends
            patientId={patient.patient_id}
            patientName={patient.full_name || patient.name}
          />

          {/* Doctor Notes & Attestation */}
          <div className="bg-slate-900/70 p-5 rounded-2xl border border-slate-800 shadow-md space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Stethoscope className="w-4 h-4 text-cyan-400" />
                <h3 className="text-sm font-bold text-white">Attending Doctor Clinical Notes</h3>
              </div>
              {noteSuccess && (
                <span className="text-xs text-emerald-400 flex items-center space-x-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Notes recorded in patient profile</span>
                </span>
              )}
            </div>

            <textarea
              rows={3}
              value={doctorNoteInput}
              onChange={(e) => setDoctorNoteInput(e.target.value)}
              placeholder="Record physician clinical observations, medication adjustments, or follow-up directives..."
              className="w-full bg-slate-950/70 border border-slate-700/80 rounded-xl p-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
            />

            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleSaveDoctorNotes}
                disabled={isSavingNote || !doctorNoteInput.trim()}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white text-xs font-semibold shadow-md shadow-blue-600/20 flex items-center space-x-1.5 disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{isSavingNote ? 'Recording...' : 'Append Doctor Note'}</span>
              </button>
            </div>

            {patient.doctor_notes && (
              <div className="mt-3 pt-3 border-t border-slate-800">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                  Clinical Attestation History:
                </span>
                <div className="bg-slate-950/50 p-3 rounded-xl border border-slate-800/80 text-xs text-slate-300 font-mono whitespace-pre-wrap max-h-40 overflow-y-auto">
                  {patient.doctor_notes}
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="py-20 text-center text-slate-500 text-sm">
          Patient not found. Try searching by Patient ID or name above.
        </div>
      )}
    </div>
  );
}
