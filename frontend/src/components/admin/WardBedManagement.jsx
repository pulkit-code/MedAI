import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  Bed, Plus, CheckCircle2, AlertTriangle, RefreshCw,
  User, Stethoscope, Clock, ShieldCheck, Filter, ArrowRight
} from 'lucide-react';

const API_BASE = '/api';

export default function WardBedManagement({ onInspectPatient }) {
  const [beds, setBeds] = useState([]);
  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [selectedWard, setSelectedWard] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [showAdmitModal, setShowAdmitModal] = useState(false);
  const [admitBedNumber, setAdmitBedNumber] = useState('');
  const [admitPatientId, setAdmitPatientId] = useState('');
  const [admitDoctor, setAdmitDoctor] = useState('Dr. Sarah Jenkins');
  const [admitNotes, setAdmitNotes] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    fetchBedsAndStaff();
  }, []);

  const fetchBedsAndStaff = async () => {
    setLoading(true);
    try {
      const [bedsRes, ptsRes, docsRes] = await Promise.all([
        axios.get(`${API_BASE}/hms/beds`),
        axios.get(`${API_BASE}/patients`),
        axios.get(`${API_BASE}/auth/doctors`)
      ]);
      setBeds(bedsRes.data || []);
      const pts = ptsRes.data || [];
      setPatients(pts);
      if (pts.length > 0) setAdmitPatientId(pts[0].patient_id);
      const dcs = docsRes.data || [];
      setDoctors(dcs);
      if (dcs.length > 0) setAdmitDoctor(dcs[0].full_name);
    } catch (err) {
      console.error('Failed to load beds data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenAdmit = (bedNum) => {
    setAdmitBedNumber(bedNum);
    setShowAdmitModal(true);
  };

  const handleAdmitSubmit = async (e) => {
    e.preventDefault();
    setActionLoading(true);
    try {
      await axios.post(`${API_BASE}/hms/beds/admit`, {
        bed_number: admitBedNumber,
        patient_id: admitPatientId,
        attending_doctor: admitDoctor,
        notes: admitNotes
      });
      setFeedback({ type: 'success', text: `Patient successfully admitted to bed ${admitBedNumber}` });
      setShowAdmitModal(false);
      setAdmitNotes('');
      await fetchBedsAndStaff();
    } catch (err) {
      setFeedback({ type: 'error', text: 'Admission error: ' + (err.response?.data?.detail || err.message) });
    } finally {
      setActionLoading(false);
      setTimeout(() => setFeedback(null), 5000);
    }
  };

  const handleDischarge = async (bedNum) => {
    if (!window.confirm(`Discharge patient from bed ${bedNum} and mark bed for sanitization?`)) return;
    try {
      await axios.post(`${API_BASE}/hms/beds/discharge`, {
        bed_number: bedNum,
        discharge_summary_notes: 'Discharged in stable clinical condition'
      });
      setFeedback({ type: 'success', text: `Patient discharged from ${bedNum}. Bed set to Available.` });
      await fetchBedsAndStaff();
    } catch (err) {
      setFeedback({ type: 'error', text: 'Discharge error: ' + err.message });
    } finally {
      setTimeout(() => setFeedback(null), 5000);
    }
  };

  const wards = ['ALL', ...new Set(beds.map(b => b.ward))];
  const filteredBeds = selectedWard === 'ALL' ? beds : beds.filter(b => b.ward === selectedWard);

  const occupiedCount = beds.filter(b => b.status === 'Occupied').length;
  const availableCount = beds.filter(b => b.status === 'Available').length;

  return (
    <div className="space-y-6">

      {/* Feedback banner */}
      {feedback && (
        <div className={`p-4 rounded-2xl flex items-center justify-between text-xs font-semibold ${
          feedback.type === 'success' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-rose-50 text-rose-800 border border-rose-200'
        }`}>
          <span>{feedback.text}</span>
          <button onClick={() => setFeedback(null)}>✕</button>
        </div>
      )}

      {/* Header with Stats & Filter */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-serif font-bold text-slate-900">Ward & Inpatient Bed Occupancy</h2>
            <p className="text-xs text-slate-500">Live allocation across ICU, Emergency Trauma, Surgical, and Oncology wards.</p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-bold px-3 py-1.5 rounded-full bg-emerald-100 text-[#0d5c4d]">
              {availableCount} Available
            </span>
            <span className="text-xs font-bold px-3 py-1.5 rounded-full bg-rose-100 text-rose-800">
              {occupiedCount} Occupied
            </span>
            <button
              onClick={fetchBedsAndStaff}
              className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Ward Filter Pills */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
          <span className="text-xs font-bold text-slate-500 flex items-center gap-1 mr-2">
            <Filter className="w-3.5 h-3.5" /> Ward:
          </span>
          {wards.map((w) => (
            <button
              key={w}
              onClick={() => setSelectedWard(w)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold transition ${
                selectedWard === w
                  ? 'bg-[#0d5c4d] text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {w === 'ALL' ? 'All Wards' : w}
            </button>
          ))}
        </div>
      </div>

      {/* Interactive Bed Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {filteredBeds.map((bed) => {
          const isOccupied = bed.status === 'Occupied';
          const isCleaning = bed.status === 'Cleaning';

          return (
            <div
              key={bed.bed_number}
              className={`rounded-3xl p-5 border transition flex flex-col justify-between ${
                isOccupied
                  ? 'bg-white border-rose-200/90 shadow-xs'
                  : isCleaning
                  ? 'bg-amber-50/30 border-amber-200'
                  : 'bg-white border-slate-200/90 hover:border-emerald-300 shadow-xs'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold text-xs ${
                      isOccupied ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-[#0d5c4d]'
                    }`}>
                      <Bed className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-slate-900">{bed.bed_number}</div>
                      <div className="text-[10px] text-slate-400 font-medium">{bed.bed_type}</div>
                    </div>
                  </div>

                  <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                    isOccupied
                      ? 'bg-rose-100 text-rose-700'
                      : isCleaning
                      ? 'bg-amber-100 text-amber-700'
                      : 'bg-emerald-100 text-emerald-700'
                  }`}>
                    {bed.status}
                  </span>
                </div>

                <div className="text-xs font-semibold text-slate-500 mb-3">
                  📍 {bed.ward}
                </div>

                {isOccupied ? (
                  <div className="bg-rose-50/50 p-3 rounded-2xl border border-rose-100 space-y-1.5 mb-4">
                    <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5 text-rose-600" />
                      {bed.patient_name}
                    </div>
                    <div className="text-[10px] text-slate-500">
                      UHID: <strong className="text-slate-700">{bed.patient_id}</strong>
                    </div>
                    <div className="text-[10px] text-slate-500">
                      Doctor: <span className="font-semibold text-slate-700">{bed.attending_doctor}</span>
                    </div>
                    {bed.notes && (
                      <div className="text-[10px] text-rose-800 italic pt-1 border-t border-rose-100/60">
                        "{bed.notes}"
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="p-4 text-center rounded-2xl bg-slate-50/60 border border-slate-100 text-xs text-slate-400 mb-4">
                    {bed.notes || 'Available for immediate admission'}
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="pt-2 border-t border-slate-100 flex items-center gap-2">
                {isOccupied ? (
                  <button
                    onClick={() => handleDischarge(bed.bed_number)}
                    className="w-full py-2 rounded-xl bg-slate-100 hover:bg-rose-100 text-slate-700 hover:text-rose-700 text-xs font-bold transition"
                  >
                    Discharge Patient
                  </button>
                ) : (
                  <button
                    onClick={() => handleOpenAdmit(bed.bed_number)}
                    className="w-full py-2 rounded-xl bg-[#0d5c4d] hover:bg-[#0a463b] text-white text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-xs"
                  >
                    <Plus className="w-3.5 h-3.5" /> Admit Patient
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Admit Patient Modal */}
      {showAdmitModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">
                Admit Patient to Bed {admitBedNumber}
              </h3>
              <button onClick={() => setShowAdmitModal(false)} className="text-slate-400 hover:text-slate-600">✕</button>
            </div>

            <form onSubmit={handleAdmitSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Select Registered Patient:</label>
                <select
                  value={admitPatientId}
                  onChange={(e) => setAdmitPatientId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 text-xs font-semibold text-slate-900 focus:ring-2 focus:ring-[#0d5c4d] outline-none"
                >
                  {patients.map(p => (
                    <option key={p.patient_id} value={p.patient_id}>
                      {p.full_name || p.name} ({p.patient_id})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Attending Clinician:</label>
                <select
                  value={admitDoctor}
                  onChange={(e) => setAdmitDoctor(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 text-xs font-semibold text-slate-900 focus:ring-2 focus:ring-[#0d5c4d] outline-none"
                >
                  {doctors.map(d => (
                    <option key={d.id} value={d.full_name}>
                      {d.full_name} ({d.department})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Clinical Admission Notes:</label>
                <textarea
                  value={admitNotes}
                  onChange={(e) => setAdmitNotes(e.target.value)}
                  placeholder="e.g. Admission for acute diagnostic workup, post-procedure observation..."
                  rows={3}
                  className="w-full px-3.5 py-2 rounded-2xl border border-slate-200 text-xs font-medium text-slate-800 focus:ring-2 focus:ring-[#0d5c4d] outline-none resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAdmitModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-5 py-2 rounded-xl bg-[#0d5c4d] text-white text-xs font-bold hover:bg-[#0a463b] transition disabled:opacity-50"
                >
                  {actionLoading ? 'Admitting...' : 'Confirm Admission'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
