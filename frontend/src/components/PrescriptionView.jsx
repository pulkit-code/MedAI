import React from 'react';
import { Pill, ShieldAlert, Clock, AlertTriangle, UserCheck, Stethoscope } from 'lucide-react';

export default function PrescriptionView({ rxData }) {
  const medications = rxData?.medications || [];
  const symptoms = rxData?.symptoms || [];
  const disclaimer = rxData?.safety_disclaimer || (
    "AI-Assisted Indication: This automated analysis is generated for clinical decision support and triage. It does not substitute licensed medical diagnosis. Always cross-examine contraindications."
  );

  return (
    <div className="space-y-4">
      {/* Header Info */}
      <div className="bg-slate-900/60 p-4 rounded-xl border border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center space-x-3">
          <div className="w-9 h-9 rounded-lg bg-cyan-500/10 text-cyan-400 flex items-center justify-center">
            <Pill className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">Outpatient Prescription & Pharmacotherapy</h3>
            <p className="text-xs text-slate-400">
              {rxData?.doctor_name || 'Prescribing Physician'} • {rxData?.prescription_date || 'Current Session'}
            </p>
          </div>
        </div>

        <span className="px-3 py-1 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 text-xs font-semibold">
          {medications.length} Prescribed Agent(s)
        </span>
      </div>

      {/* Reported Symptoms Badges */}
      {symptoms.length > 0 && (
        <div className="bg-slate-950/40 p-3.5 rounded-xl border border-slate-800 flex items-center space-x-2 text-xs">
          <Stethoscope className="w-4 h-4 text-rose-400 flex-shrink-0" />
          <span className="text-slate-400 font-medium">Evaluated Clinical Symptoms:</span>
          <div className="flex flex-wrap gap-1.5">
            {symptoms.map((s, idx) => (
              <span
                key={idx}
                className="px-2 py-0.5 rounded-full bg-rose-500/10 text-rose-300 border border-rose-500/20 font-medium text-[11px]"
              >
                {s}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Grid of Prescribed Medications */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {medications.map((med, idx) => (
          <div
            key={idx}
            className="bg-slate-900/70 p-4 rounded-xl border border-slate-800 hover:border-cyan-500/40 transition-all flex flex-col justify-between"
          >
            <div>
              <div className="flex items-start justify-between mb-2">
                <div>
                  <h4 className="text-sm font-bold text-white flex items-center space-x-2">
                    <span className="text-cyan-400 font-serif italic text-base">Rx</span>
                    <span>{med.drug_name}</span>
                  </h4>
                  <span className="text-xs font-medium text-slate-300 bg-slate-800 px-2 py-0.5 rounded mt-1 inline-block">
                    {med.dosage}
                  </span>
                </div>
                <span className="px-2 py-0.5 bg-blue-500/10 text-blue-300 border border-blue-500/20 rounded text-[11px] font-mono">
                  {med.frequency}
                </span>
              </div>

              {/* Instructions and Route */}
              <div className="mt-2 text-xs text-slate-400 space-y-1">
                <p>
                  <strong className="text-slate-300">Duration:</strong> {med.duration || 'As directed'}
                </p>
                <p>
                  <strong className="text-slate-300">Route & Notes:</strong> {med.route} • {med.instructions}
                </p>
              </div>
            </div>

            {/* AI-Assisted Possible Indication */}
            {med.possible_indication && (
              <div className="mt-3 pt-2.5 border-t border-slate-800 text-[11px] bg-cyan-950/20 -mx-4 -mb-4 p-3 rounded-b-xl border-t border-cyan-900/30">
                <span className="text-cyan-400 font-semibold uppercase tracking-wider block mb-0.5">
                  AI-Assisted Therapeutic Indication:
                </span>
                <span className="text-slate-200">{med.possible_indication}</span>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Clinical Indication Summary */}
      {rxData?.clinical_indication_summary && (
        <div className="bg-slate-900/40 p-3.5 rounded-xl border border-slate-800 text-xs text-slate-300">
          <strong className="text-cyan-400">Regimen Synthesis: </strong>
          {rxData.clinical_indication_summary}
        </div>
      )}

      {/* Prominent Clinical Safety Disclaimer */}
      <div className="bg-amber-500/10 border border-amber-500/30 p-3.5 rounded-xl text-xs text-amber-200/90 flex items-start space-x-2.5">
        <ShieldAlert className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
        <div>
          <span className="font-bold text-amber-300 uppercase tracking-wider block mb-0.5">
            Clinical Safety & Regulatory Disclaimer
          </span>
          <p className="leading-relaxed">{disclaimer}</p>
        </div>
      </div>
    </div>
  );
}
