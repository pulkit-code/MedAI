import React from 'react';
import { ClipboardList, Calendar, Pill, CheckCircle2, UserCheck, Stethoscope } from 'lucide-react';

export default function DischargeView({ dischargeData, category = 'Discharge Summary' }) {
  const dx = dischargeData?.primary_diagnosis || 'Inpatient Clinical Care';
  const course = dischargeData?.hospital_course || 'Uneventful hospital stay with complete clinical recovery.';
  const meds = dischargeData?.discharge_medications || [];
  const condition = dischargeData?.discharge_condition || 'Stable';
  const followUp = dischargeData?.follow_up_instructions || 'Follow-up with primary physician in 7 to 10 days.';

  return (
    <div className="space-y-4">
      {/* Header Info */}
      <div className="bg-slate-900/60 p-4 rounded-xl border border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center space-x-3">
          <div className="w-9 h-9 rounded-lg bg-amber-500/10 text-amber-400 flex items-center justify-center">
            <ClipboardList className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">{category}</h3>
            <p className="text-xs text-slate-400">
              Admission: {dischargeData?.admission_date || 'N/A'} • Discharge: {dischargeData?.discharge_date || 'N/A'}
            </p>
          </div>
        </div>

        <span className="px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 text-xs font-semibold flex items-center space-x-1">
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span>Status: {condition}</span>
        </span>
      </div>

      {/* Primary Diagnosis */}
      <div className="bg-amber-950/20 border border-amber-500/30 p-4 rounded-xl">
        <span className="text-xs font-bold text-amber-400 uppercase tracking-wider block mb-1">
          Final / Primary Diagnosis
        </span>
        <p className="text-sm text-slate-100 font-medium">{dx}</p>
      </div>

      {/* Hospital Course */}
      <div className="bg-slate-950/40 p-4 rounded-xl border border-slate-800">
        <span className="text-xs font-bold text-slate-300 uppercase tracking-wider block mb-2">
          Summary of Inpatient Clinical Course
        </span>
        <p className="text-xs text-slate-300 leading-relaxed">{course}</p>
      </div>

      {/* Discharge Medications & Follow-up */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Meds */}
        <div className="bg-slate-900/40 p-4 rounded-xl border border-slate-800">
          <span className="text-xs font-bold text-cyan-400 uppercase tracking-wider block mb-2 flex items-center space-x-1.5">
            <Pill className="w-3.5 h-3.5" />
            <span>Discharge Medications</span>
          </span>
          {meds.length > 0 ? (
            <ul className="space-y-1.5 text-xs text-slate-300">
              {meds.map((m, idx) => (
                <li key={idx} className="flex items-start space-x-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 mt-1.5 flex-shrink-0"></span>
                  <span>{m}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-slate-500 italic">No discharge medications listed.</p>
          )}
        </div>

        {/* Follow-up */}
        <div className="bg-slate-900/40 p-4 rounded-xl border border-slate-800">
          <span className="text-xs font-bold text-amber-400 uppercase tracking-wider block mb-2 flex items-center space-x-1.5">
            <Calendar className="w-3.5 h-3.5" />
            <span>Follow-up & Instructions</span>
          </span>
          <p className="text-xs text-slate-300 leading-relaxed">{followUp}</p>
        </div>
      </div>
    </div>
  );
}
