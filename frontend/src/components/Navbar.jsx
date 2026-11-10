import React from 'react';
import { Activity, Database, Cpu, RefreshCw, Shield, Stethoscope, LogOut, ArrowLeftRight } from 'lucide-react';

export default function Navbar({
  systemHealth,
  onLoadSamples,
  loadingSamples,
  currentUser,
  currentRole,
  onSwitchRole,
  onLogout
}) {
  return (
    <header className="bg-slate-900/90 backdrop-blur-md border-b border-slate-800 sticky top-0 z-40 px-6 py-3.5">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Brand */}
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/20">
            <Activity className="w-6 h-6 text-white animate-pulse" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-xl font-bold tracking-tight text-white">HospitalDocAI</h1>
              <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                v2.0
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Clinical Document Segregation, Biomedical NER & Multi-Role EHR Platform
            </p>
          </div>
        </div>

        {/* Engine Statuses, Active Role & Controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Active Role Indicator */}
          {currentUser && (
            <div className="flex items-center space-x-2 bg-slate-800/90 px-3 py-1 rounded-xl border border-slate-700 text-xs">
              {currentRole === 'doctor' ? (
                <div className="flex items-center space-x-1.5 text-blue-400 font-semibold">
                  <Stethoscope className="w-3.5 h-3.5" />
                  <span>Doctor Panel: {currentUser.full_name}</span>
                </div>
              ) : (
                <div className="flex items-center space-x-1.5 text-cyan-400 font-semibold">
                  <Shield className="w-3.5 h-3.5" />
                  <span>Admin Panel: {currentUser.full_name}</span>
                </div>
              )}
            </div>
          )}

          {/* Quick Role Toggle */}
          <button
            onClick={onSwitchRole}
            className="flex items-center space-x-1 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium border border-slate-700 transition-all"
            title="Switch between Admin and Doctor View"
          >
            <ArrowLeftRight className="w-3.5 h-3.5 text-cyan-400" />
            <span>Switch to {currentRole === 'doctor' ? 'Admin Mode' : 'Doctor Panel'}</span>
          </button>

          {/* Load Demo Documents */}
          <button
            onClick={onLoadSamples}
            disabled={loadingSamples}
            className="flex items-center space-x-1.5 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white text-xs font-medium px-3.5 py-1.5 rounded-lg shadow-md transition-all disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingSamples ? 'animate-spin' : ''}`} />
            <span>{loadingSamples ? 'Seeding...' : 'Load Demo Files'}</span>
          </button>

          {/* Logout */}
          <button
            onClick={onLogout}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-500/20 hover:text-rose-400 text-slate-400 border border-slate-700 transition-colors"
            title="Log out or switch user"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
