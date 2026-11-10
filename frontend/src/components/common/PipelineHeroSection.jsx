import React, { useState } from 'react';
import {
  FileText, Sparkles, CheckCircle2, ArrowRight, Upload,
  Download, Presentation, Table, FileCheck
} from 'lucide-react';

export default function PipelineHeroSection({ onUploadClick, onSummaryClick }) {
  const [activeChip, setActiveChip] = useState('brief');

  return (
    <div className="bg-white border border-slate-200/80 rounded-3xl p-6 lg:p-10 shadow-sm overflow-hidden mb-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        
        {/* Left Column: Headline & Value Proposition */}
        <div className="lg:col-span-6 space-y-5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#e8f5f1] text-[#0d5c4d] text-xs font-semibold">
            <span className="w-2 h-2 rounded-full bg-[#0d5c4d]"></span>
            Medical Document & Literature Intelligence
          </div>

          <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-bold text-slate-900 font-serif leading-[1.15] tracking-tight">
            One platform for clinical records & IAO report summaries.
          </h1>

          <p className="text-sm text-slate-600 leading-relaxed max-w-xl">
            HospitalDocAI unites OCR document extraction, Lab vs Radiology classification verification, automated IAO report summarization by Junior Doctors to brief Senior Consultants before consultation, and autonomous clinical intelligence across segregated patient folders.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              onClick={onUploadClick}
              className="flex items-center gap-2 bg-[#0d5c4d] hover:bg-[#09473b] text-white text-xs font-semibold px-6 py-3 rounded-full shadow-sm hover:shadow transition"
            >
              <Upload className="w-3.5 h-3.5" />
              Ingest Medical Report
            </button>
            <button
              onClick={onSummaryClick}
              className="flex items-center gap-2 bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 text-xs font-semibold px-6 py-3 rounded-full shadow-sm hover:shadow transition"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#0d5c4d]" />
              Generate IAO Summary
            </button>
          </div>
        </div>

        {/* Right Column: Live Pipeline Demo Mac-Styled Card */}
        <div className="lg:col-span-6">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden">
            {/* Window Top Controls */}
            <div className="px-5 py-3 border-b border-slate-100 flex items-center justify-between bg-slate-50/60">
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-red-400 inline-block"></span>
                <span className="w-3 h-3 rounded-full bg-amber-400 inline-block"></span>
                <span className="w-3 h-3 rounded-full bg-emerald-400 inline-block"></span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono font-bold tracking-wider text-slate-500 uppercase">
                  LIVE PIPELINE DEMO • IAO WORKUP
                </span>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Bio_ClinicalBERT Verified
                </span>
              </div>
            </div>

            {/* Pipeline Demo Body */}
            <div className="p-5 space-y-3.5">
              
              {/* Document Banner */}
              <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-xl flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-emerald-100 text-[#0d5c4d] flex items-center justify-center shrink-0">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate">Biopsy_Histopathology_Report_UHID89412.pdf</p>
                    <p className="text-[11px] text-slate-500">CR No: 2026-89412 • Patient: Mrs. Anita Gupta</p>
                  </div>
                </div>
                <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-emerald-100/70 text-[#0d5c4d] border border-emerald-200 shrink-0">
                  Lab • Agree (96%)
                </span>
              </div>

              {/* Resident Request Message Bubble - Deep Forest Teal */}
              <div className="p-4 rounded-xl bg-[#0d5c4d] text-white shadow-sm">
                <p className="text-xs leading-relaxed font-normal">
                  <strong>Junior Resident Request:</strong> Synthesize patient reports into an IAO Consultation Brief for Dr. Senior Consultant before OPD review.
                </p>
              </div>

              {/* IAO Clinical Brief Generated Box */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                <p className="text-slate-800 leading-relaxed">
                  <strong>IAO Clinical Brief Generated:</strong> 52Y Female (Mrs. Anita Gupta) presenting with Invasive Ductal Carcinoma (Grade III, Nottingham 8/9). Receptor status: ER+ (90%), PR+ (80%), HER2 1+ (Neg), Ki-67 High (45%). 3/14 positive axillary nodes. Hematology stable. <span className="text-red-700 font-semibold">Alert: Positive nodal status; recommend MDT Tumor Board review.</span>
                </p>
                <div className="text-[11px] text-[#0d5c4d] font-medium flex items-center gap-1 pt-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  [Source: Biopsy_Histopathology_UHID89412] • IAO Dossier Ready
                </div>
              </div>

              {/* Export Chips */}
              <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-100">
                <button
                  onClick={() => setActiveChip('presentation')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                    activeChip === 'presentation'
                      ? 'bg-slate-900 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  <Presentation className="w-3 h-3 text-[#0d5c4d]" />
                  Presentation (.pptx)
                </button>
                <button
                  onClick={() => setActiveChip('biomarkers')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                    activeChip === 'biomarkers'
                      ? 'bg-slate-900 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  <Table className="w-3 h-3 text-emerald-600" />
                  Biomarkers (.xlsx)
                </button>
                <button
                  onClick={() => setActiveChip('brief')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                    activeChip === 'brief'
                      ? 'bg-slate-900 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  <FileCheck className="w-3 h-3 text-blue-600" />
                  Clinical Brief (.pdf)
                </button>
              </div>

            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
