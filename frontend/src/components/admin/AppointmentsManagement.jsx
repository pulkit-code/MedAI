import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  Calendar, Clock, Plus, User, Stethoscope, CheckCircle2,
  AlertCircle, RefreshCw, Filter, ChevronRight, Search
} from 'lucide-react';

const API_BASE = '/api';

export default function AppointmentsManagement() {
  const [appointments, setAppointments] = useState([]);
  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [showBookModal, setShowBookModal] = useState(false);

  // Form State
  const [newPatientId, setNewPatientId] = useState('');
  const [newDoctorId, setNewDoctorId] = useState('');
  const [newDateTime, setNewDateTime] = useState('');
  const [newType, setNewType] = useState('Consultation');
  const [newSymptoms, setNewSymptoms] = useState('');
  const [newNotes, setNewNotes] = useState('');
  const [bookingLoading, setBookingLoading] = useState(false);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [aptRes, ptsRes, docsRes] = await Promise.all([
        axios.get(`${API_BASE}/hms/appointments`),
        axios.get(`${API_BASE}/patients`),
        axios.get(`${API_BASE}/auth/doctors`)
      ]);
      setAppointments(aptRes.data || []);
      const pts = ptsRes.data || [];
      setPatients(pts);
      if (pts.length > 0) setNewPatientId(pts[0].patient_id);
      const dcs = docsRes.data || [];
      setDoctors(dcs);
      if (dcs.length > 0) setNewDoctorId(dcs[0].id);

      // Default date time to today 11:00
      const today = new Date().toISOString().slice(0, 16);
      setNewDateTime(today);
    } catch (err) {
      console.error('Failed to load appointments:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (aptId, newStatus) => {
    try {
      await axios.patch(`${API_BASE}/hms/appointments/${aptId}/status?status=${newStatus}`);
      setFeedback({ type: 'success', text: `Appointment status updated to '${newStatus}'` });
      await fetchData();
    } catch (err) {
      setFeedback({ type: 'error', text: 'Status update failed: ' + err.message });
    } finally {
      setTimeout(() => setFeedback(null), 4000);
    }
  };

  const handleBookSubmit = async (e) => {
    e.preventDefault();
    setBookingLoading(true);
    try {
      await axios.post(`${API_BASE}/hms/appointments`, {
        patient_id: newPatientId,
        doctor_id: newDoctorId,
        appointment_time: newDateTime,
        type: newType,
        symptoms: newSymptoms,
        notes: newNotes
      });
      setFeedback({ type: 'success', text: 'Appointment booked successfully!' });
      setShowBookModal(false);
      setNewSymptoms('');
      setNewNotes('');
      await fetchData();
    } catch (err) {
      setFeedback({ type: 'error', text: 'Booking error: ' + (err.response?.data?.detail || err.message) });
    } finally {
      setBookingLoading(false);
      setTimeout(() => setFeedback(null), 5000);
    }
  };

  const filteredApts = statusFilter === 'ALL'
    ? appointments
    : appointments.filter(a => a.status === statusFilter);

  return (
    <div className="space-y-6">

      {feedback && (
        <div className={`p-4 rounded-2xl flex items-center justify-between text-xs font-semibold ${
          feedback.type === 'success' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-rose-50 text-rose-800 border border-rose-200'
        }`}>
          <span>{feedback.text}</span>
          <button onClick={() => setFeedback(null)}>✕</button>
        </div>
      )}

      {/* Header with Quick Actions */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-serif font-bold text-slate-900">Outpatient Consultation & OPD Schedule</h2>
          <p className="text-xs text-slate-500">Manage patient consultations, doctor queue status, and follow-up clinical visits.</p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowBookModal(true)}
            className="px-4 py-2.5 rounded-full bg-[#0d5c4d] hover:bg-[#0a463b] text-white text-xs font-bold transition flex items-center gap-2 shadow-xs"
          >
            <Plus className="w-4 h-4" /> Book Appointment
          </button>
          <button
            onClick={fetchData}
            className="p-2.5 rounded-full border border-slate-200 hover:bg-slate-50 text-slate-600"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Status Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {['ALL', 'Scheduled', 'In Consultation', 'Completed', 'Cancelled'].map((st) => (
          <button
            key={st}
            onClick={() => setStatusFilter(st)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition ${
              statusFilter === st
                ? 'bg-[#0d5c4d] text-white shadow-xs'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            {st === 'ALL' ? `All (${appointments.length})` : `${st} (${appointments.filter(a => a.status === st).length})`}
          </button>
        ))}
      </div>

      {/* Appointments List */}
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden">
        {filteredApts.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-400">No appointments found in this view.</div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredApts.map((apt) => {
              const timeStr = apt.appointment_time?.replace('T', ' • ').slice(0, 18) || 'Today';
              return (
                <div
                  key={apt.id}
                  className="p-5 hover:bg-slate-50/70 transition flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-4 min-w-0">
                    <div className="w-10 h-10 rounded-2xl bg-teal-50 text-[#0d5c4d] flex items-center justify-center shrink-0 font-bold text-xs border border-teal-100">
                      <Clock className="w-4 h-4" />
                    </div>

                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-slate-900">{apt.patient_name}</span>
                        <span className="text-[10px] text-slate-400 font-mono">({apt.patient_id})</span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                          {apt.type}
                        </span>
                      </div>

                      <div className="text-xs text-slate-600 flex items-center gap-2">
                        <span>Doctor: <strong className="text-slate-800">{apt.doctor_name}</strong></span>
                        <span>•</span>
                        <span className="text-[#0d5c4d] font-semibold">{apt.department}</span>
                      </div>

                      <div className="text-[11px] text-slate-400">
                        Scheduled for: <span className="font-semibold text-slate-700">{timeStr}</span>
                      </div>

                      {apt.symptoms && (
                        <div className="text-xs text-slate-600 bg-slate-50 px-2.5 py-1 rounded-xl border border-slate-100 inline-block mt-1">
                          Symptoms: {apt.symptoms}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Status & Change Action */}
                  <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
                    <select
                      value={apt.status}
                      onChange={(e) => handleStatusChange(apt.id, e.target.value)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold border outline-none cursor-pointer ${
                        apt.status === 'In Consultation'
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                          : apt.status === 'Completed'
                          ? 'bg-blue-50 text-blue-800 border-blue-200'
                          : apt.status === 'Cancelled'
                          ? 'bg-rose-50 text-rose-800 border-rose-200'
                          : 'bg-amber-50 text-amber-800 border-amber-300'
                      }`}
                    >
                      <option value="Scheduled">Scheduled</option>
                      <option value="In Consultation">In Consultation</option>
                      <option value="Completed">Completed</option>
                      <option value="Cancelled">Cancelled</option>
                    </select>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Book Appointment Modal */}
      {showBookModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">Book Patient Consultation</h3>
              <button onClick={() => setShowBookModal(false)} className="text-slate-400 hover:text-slate-600">✕</button>
            </div>

            <form onSubmit={handleBookSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Patient:</label>
                  <select
                    value={newPatientId}
                    onChange={(e) => setNewPatientId(e.target.value)}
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
                  <label className="block text-xs font-bold text-slate-700 mb-1">Doctor & Department:</label>
                  <select
                    value={newDoctorId}
                    onChange={(e) => setNewDoctorId(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 text-xs font-semibold text-slate-900 focus:ring-2 focus:ring-[#0d5c4d] outline-none"
                  >
                    {doctors.map(d => (
                      <option key={d.id} value={d.id}>
                        {d.full_name} ({d.department})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Date & Time:</label>
                  <input
                    type="datetime-local"
                    value={newDateTime}
                    onChange={(e) => setNewDateTime(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-2xl border border-slate-200 text-xs font-semibold text-slate-900 focus:ring-2 focus:ring-[#0d5c4d] outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Visit Type:</label>
                  <select
                    value={newType}
                    onChange={(e) => setNewType(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-2xl border border-slate-200 text-xs font-semibold text-slate-900 focus:ring-2 focus:ring-[#0d5c4d] outline-none"
                  >
                    <option value="Consultation">OPD Consultation</option>
                    <option value="Follow-up">Post-Discharge Follow-up</option>
                    <option value="Diagnostic Review">Lab & Radiology Review</option>
                    <option value="Emergency">Emergency Triage</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Presenting Symptoms / Reason:</label>
                <input
                  type="text"
                  value={newSymptoms}
                  onChange={(e) => setNewSymptoms(e.target.value)}
                  placeholder="e.g. Follow-up for CBC & PET-CT scan review..."
                  className="w-full px-3.5 py-2 rounded-2xl border border-slate-200 text-xs font-medium text-slate-800 focus:ring-2 focus:ring-[#0d5c4d] outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowBookModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={bookingLoading}
                  className="px-5 py-2 rounded-xl bg-[#0d5c4d] text-white text-xs font-bold hover:bg-[#0a463b] transition disabled:opacity-50"
                >
                  {bookingLoading ? 'Booking...' : 'Confirm Appointment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
