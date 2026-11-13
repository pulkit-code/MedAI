import React, { useState } from 'react';
import {
  Users, UserPlus, Folder, FileText, ChevronRight,
  Search, Eye, Calendar, Sparkles, FolderOpen
} from 'lucide-react';
import RegisterPatientModal from '../RegisterPatientModal';

const CATEGORY_STYLES = {
  Laboratory: { bg: 'bg-emerald-50', text: 'text-[#0d5c4d]', border: 'border-emerald-200' },
  Radiology: { bg: 'bg-purple-50', text: 'text-purple-800', border: 'border-purple-200' },
  Prescription: { bg: 'bg-teal-50', text: 'text-teal-800', border: 'border-teal-200' },
  'Discharge Summary': { bg: 'bg-amber-50', text: 'text-amber-800', border: 'border-amber-200' },
  Consultation: { bg: 'bg-blue-50', text: 'text-blue-800', border: 'border-blue-200' },
  Other: { bg: 'bg-slate-50', text: 'text-slate-800', border: 'border-slate-200' },
};

export default function PatientRegistry({ patients, documents, onPatientCreated, onRefresh, onInspectDoc }) {
  const [showRegister, setShowRegister] = useState(false);
  const [search, setSearch] = useState('');
  const [expandedId, setExpandedId] = useState(patients[0]?.patient_id || null);

  const filtered = patients.filter(p => {
    const q = search.toLowerCase();
    return (
      (p.patient_id || '').toLowerCase().includes(q) ||
      (p.full_name || p.name || '').toLowerCase().includes(q) ||
      (p.phone || '').toLowerCase().includes(q)
    );
  });

  const getPatientDocs = (patientId) => documents.filter(d => d.patient_id === patientId);

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 font-serif">Patient Directory & Folder Segregation</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {patients.length} registered patient profiles with isolated categorized clinical repositories
          </p>
        </div>
        <button
          onClick={() => setShowRegister(true)}
          className="flex items-center gap-2 bg-[#0d5c4d] hover:bg-[#09473b] text-white text-xs font-semibold px-5 py-2.5 rounded-full shadow-sm transition"
        >
          <UserPlus className="w-4 h-4" />
          <span>Register New Patient</span>
        </button>
      </div>

      {/* Search Input */}
      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <input
          type="text"
          placeholder="Search by Patient UHID, Legal Name, or Phone..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="w-full bg-white border border-slate-200 rounded-2xl pl-11 pr-4 py-3 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#0d5c4d] transition shadow-xs"
        />
      </div>

      {/* Patient Cards List */}
      <div className="space-y-4">
        {filtered.length === 0 ? (
          <div className="py-20 text-center bg-white border border-slate-200 rounded-3xl">
            <Users className="w-12 h-12 mx-auto mb-3 text-slate-300" />
            <p className="text-sm font-semibold text-slate-700">No patients found</p>
            <button
              onClick={() => setShowRegister(true)}
              className="mt-3 text-xs text-[#0d5c4d] font-semibold hover:underline"
            >
              Click here to register your first patient →
            </button>
          </div>
        ) : (
          filtered.map(patient => {
            const pid = patient.patient_id;
            const name = patient.full_name || patient.name || 'Unknown Patient';
            const patientDocs = getPatientDocs(pid);
            const isExpanded = expandedId === pid;

            // Group by category folders
            const folderGroups = patientDocs.reduce((acc, d) => {
              const cat = d.classification?.predicted_category || 'Other';
              if (!acc[cat]) acc[cat] = [];
              acc[cat].push(d);
              return acc;
            }, {});

            return (
              <div
                key={pid}
                className="bg-white border border-slate-200/90 hover:border-slate-300 rounded-3xl shadow-xs overflow-hidden transition"
              >
                {/* Patient Header Bar */}
                <div
                  className="p-5 sm:p-6 cursor-pointer flex items-center justify-between gap-4 select-none"
                  onClick={() => setExpandedId(isExpanded ? null : pid)}
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="w-12 h-12 rounded-2xl bg-[#0d5c4d]/10 text-[#0d5c4d] flex items-center justify-center font-bold text-lg shrink-0">
                      {name.charAt(0)}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-base font-bold text-slate-900 font-serif truncate">{name}</h3>
                        <span className="font-mono text-xs font-bold text-[#0d5c4d] bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                          {pid}
                        </span>
                        {patient.blood_group && (
                          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-red-50 text-red-700 border border-red-200">
                            {patient.blood_group}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-3 mt-1 text-xs text-slate-500 flex-wrap">
                        {patient.age && <span>Age: <strong className="text-slate-700">{patient.age}Y</strong></span>}
                        {patient.gender && <span>• Biological Sex: <strong className="text-slate-700">{patient.gender}</strong></span>}
                        {patient.phone && <span>• {patient.phone}</span>}
                        {patient.emergency_contact && <span className="truncate">• ICE: {patient.emergency_contact}</span>}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 shrink-0">
                    <div className="text-right hidden sm:block">
                      <span className="text-sm font-bold text-slate-900 font-serif">{patientDocs.length}</span>
                      <span className="text-xs text-slate-500 block">Documents</span>
                    </div>
                    {/* Storage usage mini bar */}
                    {patient.storage_pct !== undefined && (
                      <div className="hidden md:block text-right min-w-[80px]">
                        <div className="text-[11px] font-bold text-slate-700 mb-0.5">
                          {patient.storage_used_gb?.toFixed(2) || '0.00'} / 2 GB
                        </div>
                        <div className="w-20 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${
                              patient.storage_pct > 85 ? 'bg-red-500' : patient.storage_pct > 60 ? 'bg-amber-500' : 'bg-[#0d5c4d]'
                            }`}
                            style={{ width: `${Math.min(100, patient.storage_pct || 0)}%` }}
                          />
                        </div>
                      </div>
                    )}
                    <div className={`w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center transition ${isExpanded ? 'rotate-90 bg-emerald-50 text-[#0d5c4d]' : 'text-slate-400'}`}>
                      <ChevronRight className="w-4 h-4" />
                    </div>
                  </div>
                </div>

                {/* Expanded Segregated Folders Explorer */}
                {isExpanded && (
                  <div className="border-t border-slate-100 p-5 sm:p-6 bg-slate-50/50 space-y-5">
                    
                    {/* Clinical Overview Badges */}
                    <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-white border border-slate-200/90 rounded-2xl">
                      <div className="flex flex-wrap gap-2 text-xs">
                        <span className="text-slate-500 self-center font-medium">Categorized Folders:</span>
                        {Object.entries(folderGroups).map(([cat, docs]) => {
                          const style = CATEGORY_STYLES[cat] || CATEGORY_STYLES.Other;
                          return (
                            <span key={cat} className={`px-2.5 py-1 rounded-full text-xs font-semibold ${style.bg} ${style.text} border ${style.border}`}>
                              {cat}: {docs.length}
                            </span>
                          );
                        })}
                        {Object.keys(folderGroups).length === 0 && (
                          <span className="text-slate-400 italic">No documents uploaded yet for this patient.</span>
                        )}
                      </div>

                      <div className="text-xs font-mono text-[#0d5c4d] bg-emerald-50 px-3 py-1 rounded-lg border border-emerald-200">
                        uploads/{pid}/{'{category}'}/
                      </div>
                    </div>

                    {/* Patient Health Notes */}
                    {(patient.allergies?.length > 0 || patient.chronic_conditions?.length > 0 || patient.doctor_notes) && (
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                        {patient.allergies?.length > 0 && (
                          <div className="p-3.5 bg-red-50/60 border border-red-200 rounded-xl">
                            <span className="font-bold text-red-800 block mb-1">Drug Allergies:</span>
                            <span className="text-red-700">{Array.isArray(patient.allergies) ? patient.allergies.join(', ') : patient.allergies}</span>
                          </div>
                        )}
                        {patient.chronic_conditions?.length > 0 && (
                          <div className="p-3.5 bg-amber-50/60 border border-amber-200 rounded-xl">
                            <span className="font-bold text-amber-800 block mb-1">Chronic Conditions:</span>
                            <span className="text-amber-700">{Array.isArray(patient.chronic_conditions) ? patient.chronic_conditions.join(', ') : patient.chronic_conditions}</span>
                          </div>
                        )}
                        {patient.doctor_notes && (
                          <div className="p-3.5 bg-white border border-slate-200 rounded-xl">
                            <span className="font-bold text-[#0d5c4d] block mb-1">Doctor Attestation Notes:</span>
                            <span className="text-slate-600 line-clamp-2">{patient.doctor_notes}</span>
                          </div>
                        )}
                      </div>
                    )}

                    {/* List of Files in Folders */}
                    <div className="space-y-2">
                      <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                        <FolderOpen className="w-4 h-4 text-[#0d5c4d]" />
                        Segregated Files inside {pid} Repository ({patientDocs.length})
                      </h4>

                      {patientDocs.length === 0 ? (
                        <p className="p-4 bg-white border border-slate-200 rounded-2xl text-xs text-slate-400 text-center">
                          No hospital documents attached yet. Ingest documents from the Upload section.
                        </p>
                      ) : (
                        <div className="space-y-2">
                          {patientDocs.map(doc => {
                            const cat = doc.classification?.predicted_category || 'Other';
                            const style = CATEGORY_STYLES[cat] || CATEGORY_STYLES.Other;
                            return (
                              <div
                                key={doc.id}
                                className="p-3.5 bg-white border border-slate-200/90 rounded-2xl flex items-center justify-between gap-3 hover:border-slate-300 transition shadow-2xs"
                              >
                                <div className="flex items-center gap-3 min-w-0">
                                  <FileText className="w-4 h-4 text-[#0d5c4d] shrink-0" />
                                  <div className="min-w-0">
                                    <p className="text-xs font-bold text-slate-800 truncate">{doc.filename}</p>
                                    <p className="text-[11px] text-slate-500 font-mono truncate">{doc.folder_path}</p>
                                  </div>
                                </div>

                                <div className="flex items-center gap-2.5 shrink-0">
                                  <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${style.bg} ${style.text} border ${style.border}`}>
                                    {cat}
                                  </span>
                                  <button
                                    onClick={() => onInspectDoc && onInspectDoc(doc)}
                                    className="flex items-center gap-1 text-xs font-semibold text-[#0d5c4d] bg-emerald-50 hover:bg-emerald-100/70 border border-emerald-200 px-3 py-1.5 rounded-full transition"
                                  >
                                    <Eye className="w-3.5 h-3.5" />
                                    <span>Inspect (Image + Text)</span>
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Patient Registration Modal */}
      {showRegister && (
        <RegisterPatientModal
          onClose={() => setShowRegister(false)}
          onPatientCreated={async () => {
            setShowRegister(false);
            await onPatientCreated();
          }}
        />
      )}

    </div>
  );
}
