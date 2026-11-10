import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  Stethoscope, UserPlus, Search, Shield, Trash2,
  CheckCircle2, AlertCircle, RefreshCw, X, Key, Mail, Phone, Award
} from 'lucide-react';

const API_BASE = '/api';

const DEPARTMENTS = [
  'Internal Medicine & Clinical Diagnostics',
  'Cardiovascular & Pulmonary Diagnostics',
  'Clinical Oncology & Surgical Pathology',
  'Diagnostic Radiology & Imaging',
  'Emergency & Critical Care Medicine',
  'General Surgery & Orthopedics',
  'Pediatrics & Neonatology'
];

export default function DoctorStaffRegistry() {
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  // Form states
  const [fullName, setFullName] = useState('');
  const [department, setDepartment] = useState(DEPARTMENTS[0]);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('doctor123');
  const [licenseId, setLicenseId] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [qualification, setQualification] = useState('MD, FACP');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    fetchDoctors();
  }, []);

  const fetchDoctors = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API_BASE}/auth/doctors`);
      setDoctors(res.data);
    } catch (err) {
      console.error('Failed to load doctors:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddDoctor = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setSubmitting(true);
    try {
      const res = await axios.post(`${API_BASE}/auth/doctors`, {
        full_name: fullName,
        username,
        password,
        department,
        license_id: licenseId || undefined,
        email,
        phone,
        qualification
      });
      setSuccessMsg(res.data.message || 'Doctor registered successfully!');
      await fetchDoctors();
      setTimeout(() => {
        setShowAddModal(false);
        setSuccessMsg('');
        // Reset form
        setFullName('');
        setUsername('');
        setPassword('doctor123');
        setLicenseId('');
        setEmail('');
        setPhone('');
      }, 1000);
    } catch (err) {
      setErrorMsg(err.response?.data?.detail || 'Failed to register doctor.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteDoctor = async (docId, name) => {
    if (!window.confirm(`Are you sure you want to remove ${name} from the medical staff?`)) return;
    setDeletingId(docId);
    try {
      await axios.delete(`${API_BASE}/auth/doctors/${docId}`);
      await fetchDoctors();
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to delete doctor.');
    } finally {
      setDeletingId(null);
    }
  };

  const filteredDoctors = doctors.filter(d => {
    const q = search.toLowerCase();
    return (
      (d.full_name || '').toLowerCase().includes(q) ||
      (d.department || '').toLowerCase().includes(q) ||
      (d.license_id || '').toLowerCase().includes(q) ||
      (d.username || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 font-serif">Medical Staff Directory & Doctor Management</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Register and manage authorized clinical doctors with login access and department privileges
          </p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 bg-[#0d5c4d] hover:bg-[#09473b] text-white text-xs font-semibold px-4 py-2.5 rounded-full transition shadow-sm"
        >
          <UserPlus className="w-4 h-4" />
          Add New Doctor
        </button>
      </div>

      {/* Search & Stats Bar */}
      <div className="flex items-center gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search by Doctor Name, Department, License ID, or Username..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-white border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#0d5c4d] transition shadow-sm"
          />
        </div>
        <button
          onClick={fetchDoctors}
          className="p-2.5 bg-white border border-slate-200 rounded-xl text-slate-500 hover:text-[#0d5c4d] transition"
          title="Refresh List"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Doctor Cards Grid */}
      {loading ? (
        <div className="py-20 text-center text-slate-400">
          <RefreshCw className="w-8 h-8 mx-auto mb-2 animate-spin text-[#0d5c4d]" />
          <p className="text-xs">Loading medical staff registry...</p>
        </div>
      ) : filteredDoctors.length === 0 ? (
        <div className="py-20 text-center bg-white border border-slate-200 rounded-2xl">
          <Stethoscope className="w-12 h-12 mx-auto mb-3 text-slate-300" />
          <p className="text-sm font-semibold text-slate-700">No doctors match your search.</p>
          <p className="text-xs text-slate-500 mt-1">Click "Add New Doctor" to register clinical staff.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredDoctors.map((doc) => (
            <div
              key={doc.id}
              className="bg-white border border-slate-200 hover:border-slate-300 rounded-2xl p-5 shadow-sm transition hover:shadow-md flex flex-col justify-between"
            >
              <div>
                {/* Top card bar */}
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="w-11 h-11 rounded-2xl bg-[#0d5c4d]/10 text-[#0d5c4d] flex items-center justify-center font-bold text-base shrink-0">
                    {doc.full_name ? doc.full_name.replace('Dr. ', '').charAt(0) : 'D'}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                      {doc.status || 'Active'}
                    </span>
                    <button
                      onClick={() => handleDeleteDoctor(doc.id, doc.full_name)}
                      disabled={deletingId === doc.id}
                      className="text-slate-400 hover:text-red-600 p-1 rounded-lg transition"
                      title="Remove Doctor"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Doctor details */}
                <h4 className="text-sm font-bold text-slate-900 leading-snug">{doc.full_name}</h4>
                <p className="text-xs font-medium text-[#0d5c4d] mt-0.5">{doc.department}</p>
                <p className="text-[11px] text-slate-500 mt-1">{doc.qualification || 'MD / MBBS'}</p>

                <div className="mt-4 pt-3 border-t border-slate-100 space-y-1.5 text-xs text-slate-600">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">License ID:</span>
                    <span className="font-mono font-semibold text-slate-800">{doc.license_id || 'DOC-2026'}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Username:</span>
                    <span className="font-mono text-[#0d5c4d] font-medium">@{doc.username}</span>
                  </div>
                  {doc.email && (
                    <div className="flex items-center justify-between truncate">
                      <span className="text-slate-400">Email:</span>
                      <span className="text-slate-700 truncate max-w-[180px]">{doc.email}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                <span>Doctor Portal Access</span>
                <span className="text-emerald-700 font-semibold flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" /> Enabled
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Doctor Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95">
            {/* Modal Header */}
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#0d5c4d]/10 text-[#0d5c4d] flex items-center justify-center">
                  <Stethoscope className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Register New Doctor</h3>
                  <p className="text-[11px] text-slate-500">Add medical staff member with login credentials</p>
                </div>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="w-8 h-8 rounded-lg hover:bg-slate-200 text-slate-500 flex items-center justify-center transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleAddDoctor} className="p-6 space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">Doctor Full Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Dr. Rajesh Sharma, MD"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#0d5c4d] focus:bg-white transition"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">Clinical Department *</label>
                <select
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 focus:outline-none focus:border-[#0d5c4d] focus:bg-white transition"
                >
                  {DEPARTMENTS.map((dept) => (
                    <option key={dept} value={dept}>{dept}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Username *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. drsharma"
                    value={username}
                    onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/\s+/g, ''))}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#0d5c4d] focus:bg-white transition font-mono"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Password *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. doctor123"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#0d5c4d] focus:bg-white transition font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Medical License ID</label>
                  <input
                    type="text"
                    placeholder="e.g. DOC-MED-042"
                    value={licenseId}
                    onChange={(e) => setLicenseId(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#0d5c4d] focus:bg-white transition font-mono"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Qualifications</label>
                  <input
                    type="text"
                    placeholder="e.g. MD, DM, FACC"
                    value={qualification}
                    onChange={(e) => setQualification(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#0d5c4d] focus:bg-white transition"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Email</label>
                  <input
                    type="email"
                    placeholder="doctor@hospital.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#0d5c4d] focus:bg-white transition"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Phone</label>
                  <input
                    type="text"
                    placeholder="+1 (555) 000-0000"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#0d5c4d] focus:bg-white transition"
                  />
                </div>
              </div>

              {errorMsg && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  {errorMsg}
                </div>
              )}

              {successMsg && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  {successMsg}
                </div>
              )}

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 rounded-full bg-[#0d5c4d] hover:bg-[#09473b] text-white text-xs font-semibold shadow-sm transition disabled:opacity-50 flex items-center gap-2"
                >
                  {submitting && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                  Register Doctor
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
