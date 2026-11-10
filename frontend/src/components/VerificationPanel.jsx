import React, { useState } from 'react';
import { AlertTriangle, CheckCircle, Shield, X, ArrowRight, UserCheck } from 'lucide-react';
import axios from 'axios';

const API_BASE = '/api';

const TARGET_CATEGORIES = [
  'Laboratory',
  'Radiology',
  'Prescription',
  'Discharge Summary',
  'Consultation',
  'Other'
];

export default function VerificationPanel({ document, onClose, onResolved }) {
  const [selectedCategory, setSelectedCategory] = useState(
    document?.classification?.predicted_category || 'Laboratory'
  );
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);

  if (!document) return null;

  const currentCat = document.classification?.predicted_category;
  const conf = document.classification?.confidence_score || 0;
  const reason = document.verification_reason || 'Classification confidence below clinical threshold.';

  const handleResolve = async () => {
    setIsSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await axios.post(`${API_BASE}/verification/${document.id}/resolve`, {
        document_id: document.id,
        corrected_category: selectedCategory,
        notes: notes || 'Clinician verified and confirmed'
      });
      if (onResolved) {
        onResolved(res.data.document);
      }
      onClose();
    } catch (err) {
      setErrorMsg(err.response?.data?.detail || 'Failed to submit verification.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-700/80 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl space-y-4">
        {/* Header */}
        <div className="p-4 bg-slate-850 bg-slate-950/60 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-400 flex items-center justify-center border border-amber-500/20">
              <Shield className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">
                Human-in-the-Loop Clinical Verification
              </h3>
              <p className="text-[11px] text-slate-400">
                Confidence Guardrail Triggered • Clinician Review Required
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
          {/* Reason Alert */}
          <div className="bg-amber-500/10 border border-amber-500/30 p-3.5 rounded-xl text-xs text-amber-200/90 flex items-start space-x-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
            <div>
              <strong className="font-semibold text-amber-300 block mb-0.5">
                Guardrail Reason:
              </strong>
              <span>{reason}</span>
            </div>
          </div>

          {/* Current Metadata */}
          <div className="grid grid-cols-2 gap-3 text-xs bg-slate-950/40 p-3.5 rounded-xl border border-slate-800">
            <div>
              <span className="text-slate-400 block text-[11px]">Filename:</span>
              <span className="text-white font-medium truncate block">{document.filename}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[11px]">Patient:</span>
              <span className="text-white font-medium">{document.patient_name} ({document.patient_id})</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[11px]">Initial Classification:</span>
              <span className="text-cyan-400 font-semibold">{currentCat}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[11px]">Model Confidence:</span>
              <span className="font-mono text-slate-200">{(conf * 100).toFixed(1)}%</span>
            </div>
          </div>

          {/* Category Correction Selection */}
          <div>
            <label className="block text-xs font-semibold text-slate-200 mb-2">
              Select Verified Clinical Category:
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {TARGET_CATEGORIES.map((cat) => (
                <button
                  type="button"
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-2 rounded-lg text-xs font-medium border text-left transition-all ${
                    selectedCategory === cat
                      ? 'bg-cyan-500/20 border-cyan-500 text-cyan-300 font-semibold ring-1 ring-cyan-500/30'
                      : 'bg-slate-800/60 border-slate-700/60 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Clinician Review Notes */}
          <div>
            <label className="block text-xs font-semibold text-slate-200 mb-1">
              Clinician Attestation & Notes:
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g., Reviewed outpatient laboratory parameters and confirmed classification."
              className="w-full bg-slate-850 bg-slate-950/60 border border-slate-700 rounded-lg p-2.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500"
            />
          </div>

          {/* Text Excerpt Preview */}
          <div className="bg-slate-950/70 p-3 rounded-xl border border-slate-800 text-[11px] text-slate-400 max-h-36 overflow-y-auto font-mono whitespace-pre-wrap">
            {document.raw_text?.slice(0, 700) || 'No text extracted.'}
            {(document.raw_text?.length || 0) > 700 ? '...' : ''}
          </div>

          {errorMsg && (
            <p className="text-xs text-rose-400">{errorMsg}</p>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-4 bg-slate-950/60 border-t border-slate-800 flex items-center justify-end space-x-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-slate-800 text-xs font-medium text-slate-300 hover:bg-slate-700"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleResolve}
            disabled={isSubmitting}
            className="px-4 py-2 rounded-lg bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-medium shadow-md shadow-emerald-600/20 flex items-center space-x-1.5 disabled:opacity-50"
          >
            <CheckCircle className="w-4 h-4" />
            <span>{isSubmitting ? 'Attesting...' : 'Attest & Mark Verified'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
