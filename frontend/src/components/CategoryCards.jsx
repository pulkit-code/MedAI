import React from 'react';
import { FlaskConical, ScanLine, Pill, ClipboardList, Stethoscope, FolderArchive, Layers } from 'lucide-react';

const CATEGORIES_CONFIG = [
  {
    name: 'Laboratory',
    icon: FlaskConical,
    description: 'CBC, Metabolic Panels, Urine, Biochemistry',
    gradient: 'from-emerald-500/20 to-teal-500/5',
    border: 'border-emerald-500/30',
    hoverBorder: 'hover:border-emerald-400',
    activeBg: 'bg-emerald-500/10 border-emerald-500',
    textColor: 'text-emerald-400',
    badgeColor: 'bg-emerald-500/20 text-emerald-300'
  },
  {
    name: 'Radiology',
    icon: ScanLine,
    description: 'X-Ray, CT Scan, MRI, Ultrasound Reports',
    gradient: 'from-purple-500/20 to-indigo-500/5',
    border: 'border-purple-500/30',
    hoverBorder: 'hover:border-purple-400',
    activeBg: 'bg-purple-500/10 border-purple-500',
    textColor: 'text-purple-400',
    badgeColor: 'bg-purple-500/20 text-purple-300'
  },
  {
    name: 'Prescription',
    icon: Pill,
    description: 'Rx Orders, Drug Dosages, Regimens & Indications',
    gradient: 'from-cyan-500/20 to-blue-500/5',
    border: 'border-cyan-500/30',
    hoverBorder: 'hover:border-cyan-400',
    activeBg: 'bg-cyan-500/10 border-cyan-500',
    textColor: 'text-cyan-400',
    badgeColor: 'bg-cyan-500/20 text-cyan-300'
  },
  {
    name: 'Discharge Summary',
    icon: ClipboardList,
    description: 'Inpatient Stay, Course, Diagnosis & Discharge Meds',
    gradient: 'from-amber-500/20 to-orange-500/5',
    border: 'border-amber-500/30',
    hoverBorder: 'hover:border-amber-400',
    activeBg: 'bg-amber-500/10 border-amber-500',
    textColor: 'text-amber-400',
    badgeColor: 'bg-amber-500/20 text-amber-300'
  },
  {
    name: 'Consultation',
    icon: Stethoscope,
    description: 'Specialty Referrals, Physical Exam & A/P Notes',
    gradient: 'from-rose-500/20 to-pink-500/5',
    border: 'border-rose-500/30',
    hoverBorder: 'hover:border-rose-400',
    activeBg: 'bg-rose-500/10 border-rose-500',
    textColor: 'text-rose-400',
    badgeColor: 'bg-rose-500/20 text-rose-300'
  },
  {
    name: 'Other',
    icon: FolderArchive,
    description: 'Consent, Insurance Claims, Invoices & Hospital Slips',
    gradient: 'from-slate-500/20 to-zinc-500/5',
    border: 'border-slate-500/30',
    hoverBorder: 'hover:border-slate-400',
    activeBg: 'bg-slate-500/10 border-slate-500',
    textColor: 'text-slate-400',
    badgeColor: 'bg-slate-500/20 text-slate-300'
  }
];

export default function CategoryCards({ selectedCategory, onSelectCategory, categoryCounts = {}, totalDocuments = 0 }) {
  return (
    <div className="mb-6">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center space-x-2">
          <Layers className="w-4 h-4 text-cyan-400" />
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-300">
            Automated Document Segregation
          </h2>
        </div>
        <button
          onClick={() => onSelectCategory(null)}
          className={`text-xs px-3 py-1 rounded-full transition-all ${
            selectedCategory === null
              ? 'bg-cyan-500 text-white font-medium shadow-md shadow-cyan-500/20'
              : 'bg-slate-800 text-slate-400 hover:text-white'
          }`}
        >
          All Categories ({totalDocuments})
        </button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {CATEGORIES_CONFIG.map((cat) => {
          const Icon = cat.icon;
          const count = categoryCounts[cat.name] || 0;
          const isSelected = selectedCategory === cat.name;

          return (
            <div
              key={cat.name}
              onClick={() => onSelectCategory(isSelected ? null : cat.name)}
              className={`p-3.5 rounded-xl border cursor-pointer transition-all duration-200 bg-gradient-to-br ${cat.gradient} ${
                isSelected ? `${cat.activeBg} ring-1 ring-white/20 shadow-lg scale-[1.02]` : `${cat.border} ${cat.hoverBorder} hover:scale-[1.01]`
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <div className={`p-2 rounded-lg bg-slate-900/60 ${cat.textColor}`}>
                  <Icon className="w-4 h-4" />
                </div>
                <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${cat.badgeColor}`}>
                  {count}
                </span>
              </div>
              <h3 className="text-sm font-semibold text-white tracking-tight truncate">{cat.name}</h3>
              <p className="text-[11px] text-slate-400 mt-1 line-clamp-1">{cat.description}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
