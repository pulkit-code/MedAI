import React, { useState, useEffect } from 'react';
import { UserPlus, Sparkles, RefreshCw, X, Check, AlertCircle, Stethoscope, FolderPlus } from 'lucide-react';
import axios from 'axios';

const API_BASE = '/api';

export default function RegisterPatientModal({ onClose, onPatientCreated }) {
  const [patientId, setPatientId] = useState('');
  const [fullName, setFullName] = useState('');
  const [age, setAge] = useState(52);
  const [gender, setGender] = useState('Female');
  const [bloodGroup, setBloodGroup] = useState('B+');
  const [phone, setPhone] = useState('+1 (555) 345-6789');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('Greenwood Medical District, Apt 4B');
  const [allergies, setAllergies] = useState('Penicillin, Sulfa drugs');
  const [chronicConditions, setChronicConditions] = useState('Hypertension, Hyperlipidemia');
  const [emergencyContact, setEmergencyContact] = useState('Spouse: (555) 987-1234');
  const [notes, setNotes] = useState('Referred from ambulatory clinic for baseline workup and staging evaluation.');
  const [doctors, setDoctors] = useState([]);
  const [selectedDoctor, setSelectedDoctor] = useState('');

  const [isGeneratingId, setIsGeneratingId] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);

  useEffect(() => {
    fetchNextId();
    fetchDoctors();
  }, []);

  const fetchNextId = async () => {
    setIsGeneratingId(true);
    try {
      const res = await axios.get(`${API_BASE}/patients/generate-id`);
      setPatientId(res.data.generated_patient_id);
    } catch {
      const rand = Math.floor(1000 + Math.random() * 9000);
      setPatientId(`PAT-${new Date().getFullYear()}-${rand}`);
    } finally {
      setIsGeneratingId(false);
    }
  };

  const fetchDoctors = async () => {
    try {
      const res = await axios.get(`${API_BASE}/auth/doctors`);
      setDoctors(res.data);
      if (res.data.length > 0) {
        setSelectedDoctor(res.data[0].full_name);
      }
    } catch (e) {
      console.warn('Could not fetch doctors:', e);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!fullName.trim()) {
      setErrorMsg('Patient full name is required');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);

    const payload = {
      patient_id: patientId,
      full_name: fullName.trim(),
      age: Number(age) || 45,
      gender,
      blood_group: bloodGroup,
      phone,
      email,
      address,
      allergies: allergies.split(',').map(s => s.trim()).filter(Boolean),
      chronic_conditions: chronicConditions.split(',').map(s => s.trim()).filter(Boolean),
      emergency_contact: emergencyContact,
      initial_clinical_notes: selectedDoctor ? `[Attending: ${selectedDoctor}] ${notes}` : notes
    };

    try {
      const res = await axios.post(`${API_BASE}/patients`, payload);
      if (onPatientCreated) {
        onPatientCreated(res.data.patient || payload);
      }
      onClose();
    } catch (err) {
      setErrorMsg(err.response?.data?.detail || 'Failed to register patient profile.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in-95">
        
        {/* Header */}
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#0d5c4d]/10 text-[#0d5c4d] flex items-center justify-center">
              <UserPlus className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 font-serif">Patient Registration & Directory Ingestion</h3>
              <p className="text-xs text-slate-500">
                Creates patient profile and initializes physical segregated folders in <code className="font-mono text-[#0d5c4d]">uploads/{'{patient_id}'}/</code>
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg hover:bg-slate-200 text-slate-500 flex items-center justify-center transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          
          {/* Patient ID Banner */}
          <div className="p-4 bg-emerald-50/70 border border-emerald-200/80 rounded-xl flex items-center justify-between gap-3">
            <div>
              <span className="text-[11px] font-bold text-emerald-900 uppercase tracking-wider">Assigned Patient Identifier (Foreign Key)</span>
              <p className="font-mono text-base font-bold text-[#0d5c4d] mt-0.5">{patientId || 'Generating...'}</p>
            </div>
            <button
              type="button"
              onClick={fetchNextId}
              disabled={isGeneratingId}
              className="flex items-center gap-1.5 text-xs font-semibold text-[#0d5c4d] hover:bg-white bg-emerald-100/60 px-3 py-1.5 rounded-lg border border-emerald-300 transition"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isGeneratingId ? 'animate-spin' : ''}`} />
              Auto-Generate
            </button>
          </div>

          {/* Row 1: Full Name & Age */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="text-xs font-semibold text-slate-700 block mb-1">Full Legal Name *</label>
              <input
                type="text"
                required
                placeholder="e.g. Eleanor Vance or Mrs. Anita Gupta"
                value={fullName}
                onChange={e => setFullName(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#0d5c4d] focus:bg-white transition"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Age (Years) *</label>
              <input
                type="number"
                required
                min="0"
                max="125"
                value={age}
                onChange={e => setAge(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 focus:outline-none focus:border-[#0d5c4d] focus:bg-white transition"
              />
            </div>
          </div>

          {/* Row 2: Gender & Blood Group & Attending Doctor */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Biological Sex</label>
              <select
                value={gender}
                onChange={e => setGender(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 focus:outline-none focus:border-[#0d5c4d] focus:bg-white transition"
              >
                <option value="Female">Female</option>
                <option value="Male">Male</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">ABO / Rh Blood Group</label>
              <select
                value={bloodGroup}
                onChange={e => setBloodGroup(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 focus:outline-none focus:border-[#0d5c4d] focus:bg-white transition"
              >
                <option value="A+">A+</option>
                <option value="A-">A-</option>
                <option value="B+">B+</option>
                <option value="B-">B-</option>
                <option value="O+">O+</option>
                <option value="O-">O-</option>
                <option value="AB+">AB+</option>
                <option value="AB-">AB-</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Admitting Physician</label>
              <select
                value={selectedDoctor}
                onChange={e => setSelectedDoctor(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-slate-800 focus:outline-none focus:border-[#0d5c4d] focus:bg-white transition truncate"
              >
                {doctors.map(d => (
                  <option key={d.id} value={d.full_name}>{d.full_name}</option>
                ))}
                {doctors.length === 0 && <option value="Dr. Sarah Jenkins, MD">Dr. Sarah Jenkins, MD</option>}
              </select>
            </div>
          </div>

          {/* Row 3: Contact & Address */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Phone Number</label>
              <input
                type="text"
                placeholder="+1 (555) 000-0000"
                value={phone}
                onChange={e => setPhone(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#0d5c4d] focus:bg-white transition"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Emergency Contact</label>
              <input
                type="text"
                placeholder="Next of Kin: (555) 987-1234"
                value={emergencyContact}
                onChange={e => setEmergencyContact(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#0d5c4d] focus:bg-white transition"
              />
            </div>
          </div>

          {/* Row 4: Allergies & Chronic Conditions */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Known Drug Allergies</label>
              <input
                type="text"
                placeholder="e.g. Penicillin, Sulfa, Aspirin"
                value={allergies}
                onChange={e => setAllergies(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#0d5c4d] focus:bg-white transition"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Chronic Medical Conditions</label>
              <input
                type="text"
                placeholder="e.g. Hypertension, Type 2 Diabetes"
                value={chronicConditions}
                onChange={e => setChronicConditions(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#0d5c4d] focus:bg-white transition"
              />
            </div>
          </div>

          {/* Row 5: Clinical Notes */}
          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">Initial Clinical Admission Notes</label>
            <textarea
              rows={2}
              placeholder="Clinical indication, admission diagnosis, chief complaints..."
              value={notes}
              onChange={e => setNotes(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#0d5c4d] focus:bg-white transition"
            />
          </div>

          {errorMsg && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              {errorMsg}
            </div>
          )}

          {/* Folder initialization notice */}
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center gap-2.5 text-xs text-slate-600">
            <FolderPlus className="w-4 h-4 text-[#0d5c4d] shrink-0" />
            <span>
              Auto-creates physical directory paths for <strong>Laboratory</strong>, <strong>Radiology</strong>, <strong>Prescription</strong>, and <strong>Discharge Summaries</strong>.
            </span>
          </div>

          {/* Modal Actions */}
          <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-2.5 rounded-full bg-[#0d5c4d] hover:bg-[#09473b] text-white text-xs font-semibold shadow-sm transition disabled:opacity-50 flex items-center gap-2"
            >
              {isSubmitting ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  Creating Profile & Folders...
                </>
              ) : (
                <>
                  <UserPlus className="w-3.5 h-3.5" />
                  Create Patient & Folders
                </>
              )}
            </button>
          </div>
        </form>

      </div>
    </div>
  );
}
