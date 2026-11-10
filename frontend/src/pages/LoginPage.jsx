import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Shield, Stethoscope, Eye, EyeOff, AlertCircle, Activity, Check, ArrowRight } from 'lucide-react';

const API_BASE = '/api';

export default function LoginPage({ onLoginSuccess }) {
  const [selectedRole, setSelectedRole] = useState('admin');
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('admin123');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [doctors, setDoctors] = useState([]);

  useEffect(() => {
    // Fetch available doctors for 1-click convenience
    axios.get(`${API_BASE}/auth/doctors`)
      .then(res => setDoctors(res.data))
      .catch(e => console.warn('Could not load doctors for login:', e));
  }, []);

  const handleSelectRole = (role) => {
    setSelectedRole(role);
    setError('');
    if (role === 'admin') {
      setUsername('admin');
      setPassword('admin123');
    } else {
      setUsername('doctor');
      setPassword('doctor123');
    }
  };

  const handleSelectDoctor = (doc) => {
    setSelectedRole('doctor');
    setUsername(doc.username || 'doctor');
    setPassword('doctor123');
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await axios.post(`${API_BASE}/auth/login`, {
        username_or_email: username,
        password: password,
        role: selectedRole
      });
      onLoginSuccess(res.data.user);
    } catch (err) {
      setError(err.response?.data?.detail || 'Invalid username or password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 flex flex-col justify-between p-4 sm:p-6 font-sans">
      
      {/* Top Navbar Header */}
      <header className="max-w-7xl w-full mx-auto flex items-center justify-between py-2">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#0d5c4d] text-white flex items-center justify-center shadow-sm">
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-lg font-bold text-slate-900 font-serif tracking-tight">MedResearch AI</span>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-[#0d5c4d] border border-emerald-200">
                HospitalDocAI v2.5
              </span>
            </div>
            <p className="text-[11px] text-slate-500">Clinical Document & Literature Intelligence Platform</p>
          </div>
        </div>

        <div className="hidden sm:flex items-center gap-4 text-xs text-slate-600 font-medium">
          <span>Overview</span>
          <span>Document Ingestion</span>
          <span>IAO Clinical Summary</span>
          <span className="px-3 py-1.5 rounded-full bg-[#0d5c4d] text-white font-semibold">Sign In</span>
        </div>
      </header>

      {/* Main Login Body */}
      <div className="max-w-md w-full mx-auto my-auto py-8">
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xl p-8 sm:p-10 space-y-6">
          
          <div className="text-center space-y-1.5">
            <h2 className="text-2xl font-bold text-slate-900 font-serif">Hospital Staff Portal</h2>
            <p className="text-xs text-slate-500">Sign in to access clinical document segregation & summaries</p>
          </div>

          {/* Role Tabs */}
          <div className="grid grid-cols-2 gap-3 p-1.5 bg-slate-100 rounded-2xl">
            <button
              type="button"
              onClick={() => handleSelectRole('admin')}
              className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-semibold transition ${
                selectedRole === 'admin'
                  ? 'bg-white text-[#0d5c4d] shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Shield className="w-4 h-4" />
              Hospital Admin
            </button>
            <button
              type="button"
              onClick={() => handleSelectRole('doctor')}
              className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-semibold transition ${
                selectedRole === 'doctor'
                  ? 'bg-white text-[#0d5c4d] shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Stethoscope className="w-4 h-4" />
              Doctor Portal
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Username or Hospital Email</label>
              <input
                type="text"
                required
                value={username}
                onChange={e => setUsername(e.target.value)}
                placeholder={selectedRole === 'admin' ? 'admin' : 'doctor'}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#0d5c4d] focus:bg-white transition"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 pr-10 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#0d5c4d] focus:bg-white transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-full bg-[#0d5c4d] hover:bg-[#09473b] text-white text-xs font-semibold shadow-sm transition disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {loading ? 'Authenticating...' : `Sign in as ${selectedRole === 'admin' ? 'Hospital Admin' : 'Attending Doctor'}`}
              {!loading && <ArrowRight className="w-4 h-4" />}
            </button>
          </form>

          {/* Quick Demo Credentials */}
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-2">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">1-Click Test Credentials:</span>
            
            <div className="space-y-1.5">
              <button
                type="button"
                onClick={() => handleSelectRole('admin')}
                className={`w-full text-left p-2 rounded-xl text-xs flex items-center justify-between border transition ${
                  selectedRole === 'admin' && username === 'admin'
                    ? 'bg-emerald-50/80 border-emerald-300 text-[#0d5c4d]'
                    : 'bg-white border-slate-200 hover:border-slate-300 text-slate-700'
                }`}
              >
                <div>
                  <span className="font-semibold block">Hospital Administrator</span>
                  <span className="text-[11px] text-slate-400 font-mono">admin / admin123</span>
                </div>
                {selectedRole === 'admin' && <Check className="w-4 h-4 text-[#0d5c4d]" />}
              </button>

              {doctors.slice(0, 3).map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => handleSelectDoctor(d)}
                  className={`w-full text-left p-2 rounded-xl text-xs flex items-center justify-between border transition ${
                    selectedRole === 'doctor' && username === d.username
                      ? 'bg-emerald-50/80 border-emerald-300 text-[#0d5c4d]'
                      : 'bg-white border-slate-200 hover:border-slate-300 text-slate-700'
                  }`}
                >
                  <div>
                    <span className="font-semibold block">{d.full_name}</span>
                    <span className="text-[11px] text-slate-400 font-mono">@{d.username} ({d.department?.split(' ')[0]})</span>
                  </div>
                  {selectedRole === 'doctor' && username === d.username && <Check className="w-4 h-4 text-[#0d5c4d]" />}
                </button>
              ))}
            </div>
          </div>

        </div>
      </div>

      {/* Footer */}
      <footer className="max-w-7xl w-full mx-auto text-center py-2 text-xs text-slate-500">
        HospitalDocAI • Bio_ClinicalBERT & FLAN-T5 Medical Document Segregation & Summarization Engine
      </footer>

    </div>
  );
}
