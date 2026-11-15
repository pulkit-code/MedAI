import React, { useState } from 'react';
import { Shield, Stethoscope, User, Lock, ArrowRight, Activity, CheckCircle2 } from 'lucide-react';
import axios from 'axios';

const API_BASE = '/api';

export default function LoginModal({ onLoginSuccess }) {
  const [selectedRole, setSelectedRole] = useState('admin'); // 'admin' | 'doctor'
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);

  const handleRoleSelect = (role) => {
    setSelectedRole(role);
    setErrorMsg(null);
  };

  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
    setIsLoading(true);
    setErrorMsg(null);

    try {
      const res = await axios.post(`${API_BASE}/auth/login`, {
        username_or_email: username.trim(),
        password: password,
        role: selectedRole
      });
      onLoginSuccess(res.data.user, res.data.token);
    } catch (err) {
      setErrorMsg(err.response?.data?.detail || 'Invalid username or password.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-md overflow-hidden shadow-2xl">
        {/* Brand Header */}
        <div className="p-6 bg-gradient-to-b from-slate-850 to-slate-900 border-b border-slate-800 text-center">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center mx-auto mb-3 shadow-lg shadow-cyan-500/25">
            <Activity className="w-6 h-6 text-white animate-pulse" />
          </div>
          <h2 className="text-xl font-bold text-white tracking-tight">HospitalDocAI Portal</h2>
          <p className="text-xs text-slate-400 mt-1">
            Clinical Document Segregation & Patient Health Record System
          </p>
        </div>

        {/* Role Selector Tabs */}
        <div className="p-6 space-y-5">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
              Select Access Role:
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handleRoleSelect('admin')}
                className={`p-3.5 rounded-xl border text-left transition-all flex flex-col justify-between ${
                  selectedRole === 'admin'
                    ? 'bg-cyan-500/10 border-cyan-500 text-white shadow-md shadow-cyan-500/10 ring-1 ring-cyan-500/30'
                    : 'bg-slate-950/40 border-slate-800 text-slate-400 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <Shield className={`w-5 h-5 ${selectedRole === 'admin' ? 'text-cyan-400' : 'text-slate-500'}`} />
                  {selectedRole === 'admin' && <CheckCircle2 className="w-4 h-4 text-cyan-400" />}
                </div>
                <div>
                  <h4 className="text-xs font-bold text-white">Hospital Admin</h4>
                  <p className="text-[10px] text-slate-400 mt-0.5">Register patients & ingest files</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleRoleSelect('doctor')}
                className={`p-3.5 rounded-xl border text-left transition-all flex flex-col justify-between ${
                  selectedRole === 'doctor'
                    ? 'bg-blue-500/10 border-blue-500 text-white shadow-md shadow-blue-500/10 ring-1 ring-blue-500/30'
                    : 'bg-slate-950/40 border-slate-800 text-slate-400 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <Stethoscope className={`w-5 h-5 ${selectedRole === 'doctor' ? 'text-blue-400' : 'text-slate-500'}`} />
                  {selectedRole === 'doctor' && <CheckCircle2 className="w-4 h-4 text-blue-400" />}
                </div>
                <div>
                  <h4 className="text-xs font-bold text-white">Attending Doctor</h4>
                  <p className="text-[10px] text-slate-400 mt-0.5">Search patient ID & summaries</p>
                </div>
              </button>
            </div>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                {selectedRole === 'admin' ? 'Admin Username or Email' : 'Doctor Username or Email'}
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder={selectedRole === 'admin' ? 'admin' : 'doctor'}
                  className="w-full bg-slate-950/60 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-slate-950/60 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                  required
                />
              </div>
            </div>

            {errorMsg && (
              <p className="text-xs text-rose-400 bg-rose-500/10 p-2 rounded-lg border border-rose-500/20">
                {errorMsg}
              </p>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full mt-2 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-medium py-2.5 rounded-xl text-xs shadow-lg shadow-cyan-600/20 transition-all flex items-center justify-center space-x-2 disabled:opacity-50"
            >
              <span>{isLoading ? 'Verifying Credentials...' : `Sign in as ${selectedRole === 'admin' ? 'Hospital Admin' : 'Attending Doctor'}`}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

        </div>
      </div>
    </div>
  );
}
