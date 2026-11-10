import React, { useState } from 'react';
import { Sparkles, Copy, Check, RefreshCw, FileText, Stethoscope } from 'lucide-react';
import axios from 'axios';

const API_BASE = '/api';

export default function ClinicalSummaryPanel({ document, onSummaryUpdated }) {
  const [copied, setCopied] = useState(false);
  const [isRegenerating, setIsRegenerating] = useState(false);

  const summary = document?.summary;
  const docId = document?.id;
  const category = document?.classification?.predicted_category || 'Other';

  const handleCopy = () => {
    if (!summary) return;
    const fullText = `HOSPITALDOCAI CLINICAL SUMMARY
Category: ${category}
Summary: ${summary.concise_summary}

SOAP NOTATION:
Subjective: ${summary.soap_subjective || 'N/A'}
Objective: ${summary.soap_objective || 'N/A'}
Assessment: ${summary.soap_assessment || 'N/A'}
Plan: ${summary.soap_plan || 'N/A'}

Key Findings:
${(summary.key_findings || []).map(k => `• ${k}`).join('\n')}`;

    navigator.clipboard.writeText(fullText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleRegenerate = async () => {
    if (!docId) return;
    setIsRegenerating(true);
    try {
      const res = await axios.post(`${API_BASE}/summarize`, {
        document_id: docId,
        category: category,
        text: document.raw_text
      });
      if (onSummaryUpdated) {
        onSummaryUpdated(res.data);
      }
    } catch (err) {
      console.error('Failed to regenerate summary:', err);
    } finally {
      setIsRegenerating(false);
    }
  };

  return (
    <div className="bg-slate-900/60 p-5 rounded-2xl border border-slate-800 shadow-md space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
        <div className="flex items-center space-x-2.5">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-cyan-500/20 to-blue-500/20 text-cyan-400 flex items-center justify-center border border-cyan-500/30">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white flex items-center space-x-2">
              <span>Clinical Summarization Engine</span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-blue-500/10 text-blue-300 border border-blue-500/20">
                FLAN-T5
              </span>
            </h3>
            <p className="text-[11px] text-slate-400">
              Category-specific clinical abstractions with SOAP framework
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={handleRegenerate}
            disabled={isRegenerating}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium border border-slate-700 transition-all disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRegenerating ? 'animate-spin' : ''}`} />
            <span>{isRegenerating ? 'Re-running...' : 'Regenerate'}</span>
          </button>

          <button
            onClick={handleCopy}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-cyan-600/20 hover:bg-cyan-600/30 text-cyan-300 text-xs font-medium border border-cyan-500/30 transition-all"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>
      </div>

      {summary ? (
        <div className="space-y-4">
          {/* Executive Concise Summary */}
          <div className="bg-slate-950/50 p-4 rounded-xl border border-slate-800">
            <span className="text-[11px] font-bold text-cyan-400 uppercase tracking-wider block mb-1">
              Executive Clinical Brief
            </span>
            <p className="text-xs text-slate-200 leading-relaxed">
              {summary.concise_summary}
            </p>
          </div>

          {/* Structured SOAP Framework */}
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-2 flex items-center space-x-1.5">
              <Stethoscope className="w-3.5 h-3.5 text-blue-400" />
              <span>SOAP Clinical Documentation Breakdown</span>
            </span>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {/* S: Subjective */}
              <div className="bg-slate-900/40 p-3 rounded-lg border border-slate-800">
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-300 uppercase">
                  S • Subjective
                </span>
                <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
                  {summary.soap_subjective || 'Patient symptoms & encounter reason reviewed.'}
                </p>
              </div>

              {/* O: Objective */}
              <div className="bg-slate-900/40 p-3 rounded-lg border border-slate-800">
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300 uppercase">
                  O • Objective
                </span>
                <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
                  {summary.soap_objective || 'Quantitative laboratory/imaging diagnostics recorded.'}
                </p>
              </div>

              {/* A: Assessment */}
              <div className="bg-slate-900/40 p-3 rounded-lg border border-slate-800">
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 uppercase">
                  A • Assessment
                </span>
                <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
                  {summary.soap_assessment || 'Clinical impression & physiological stability evaluated.'}
                </p>
              </div>

              {/* P: Plan */}
              <div className="bg-slate-900/40 p-3 rounded-lg border border-slate-800">
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 uppercase">
                  P • Plan
                </span>
                <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
                  {summary.soap_plan || 'Medical regimen, monitoring schedule & follow-up established.'}
                </p>
              </div>
            </div>
          </div>

          {/* Key Findings Bullet List */}
          {summary.key_findings && summary.key_findings.length > 0 && (
            <div className="bg-slate-950/40 p-3.5 rounded-xl border border-slate-800">
              <span className="text-[11px] font-bold text-slate-300 uppercase tracking-wider block mb-2">
                Key Actionable Highlights
              </span>
              <ul className="space-y-1 text-xs text-slate-300">
                {summary.key_findings.map((item, idx) => (
                  <li key={idx} className="flex items-start space-x-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 mt-1.5 flex-shrink-0"></span>
                    <span className="leading-relaxed">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      ) : (
        <div className="py-8 text-center text-slate-500 text-xs">
          Summary pending or not yet generated for this document.
        </div>
      )}
    </div>
  );
}
