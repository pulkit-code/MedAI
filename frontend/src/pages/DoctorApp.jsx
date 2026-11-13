import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  Activity, Stethoscope, Search, LayoutDashboard, FileText,
  LogOut, Shield, ChevronRight, User, Folder
} from 'lucide-react';
import DoctorPatientSearch from '../components/doctor/DoctorPatientSearch';
import DoctorDashboard from '../components/doctor/DoctorDashboard';
import DocumentDualViewerModal from '../components/common/DocumentDualViewerModal';

const API_BASE = '/api';

export default function DoctorApp({ currentUser, onLogout }) {
  const [activeTab, setActiveTab] = useState('search'); // 'search', 'dashboard'
  const [patients, setPatients] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [selectedInspectDoc, setSelectedInspectDoc] = useState(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [patientsRes, docsRes] = await Promise.all([
        axios.get(`${API_BASE}/patients`),
        axios.get(`${API_BASE}/documents`),
      ]);
      setPatients(patientsRes.data);
      setDocuments(docsRes.data);
    } catch (err) {
      console.error('Failed to load doctor data:', err);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 flex flex-col font-sans">
      
      {/* Top Navbar Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/90 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          
          {/* Left: Brand Logo & Title */}
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#0d5c4d] text-white flex items-center justify-center shadow-sm shrink-0">
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-bold text-slate-900 font-serif tracking-tight">MedResearch AI</span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-[#0d5c4d] border border-emerald-200">
                  Doctor Workstation
                </span>
              </div>
            </div>
          </div>

          {/* Center: Tabs */}
          <nav className="flex items-center gap-1.5 text-xs font-semibold text-slate-600">
            <button
              onClick={() => setActiveTab('search')}
              className={`flex items-center gap-2 px-4 py-2 rounded-full transition ${
                activeTab === 'search'
                  ? 'bg-[#e8f5f1] text-[#0d5c4d] font-bold'
                  : 'hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Search className="w-3.5 h-3.5" />
              Patient IAO Workup
            </button>
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`flex items-center gap-2 px-4 py-2 rounded-full transition ${
                activeTab === 'dashboard'
                  ? 'bg-[#e8f5f1] text-[#0d5c4d] font-bold'
                  : 'hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              Clinical Dashboard
            </button>
          </nav>

          {/* Right: Doctor Profile Badge & Logout */}
          <div className="flex items-center gap-3 shrink-0">
            <div className="hidden sm:flex items-center gap-2.5 px-3 py-1.5 rounded-full bg-slate-100 border border-slate-200 text-xs">
              <div className="w-6 h-6 rounded-full bg-[#0d5c4d] text-white flex items-center justify-center text-[10px] font-bold">
                {currentUser?.full_name ? currentUser.full_name.replace('Dr. ', '').charAt(0) : 'D'}
              </div>
              <div>
                <span className="font-semibold text-slate-800 block leading-tight">{currentUser?.full_name}</span>
                <span className="text-[10px] text-slate-500">{currentUser?.department?.split(' ')[0] || 'Internal Medicine'}</span>
              </div>
            </div>

            <button
              onClick={onLogout}
              className="text-slate-400 hover:text-red-600 p-2 rounded-lg hover:bg-slate-100 transition"
              title="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>

        </div>
      </header>

      {/* Main Doctor Workstation Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8">
        {activeTab === 'search' && (
          <DoctorPatientSearch
            patients={patients}
            onInspectDoc={setSelectedInspectDoc}
          />
        )}

        {activeTab === 'dashboard' && (
          <DoctorDashboard
            currentUser={currentUser}
            patients={patients}
            documents={documents}
            onNavigate={setActiveTab}
            onInspectDoc={setSelectedInspectDoc}
          />
        )}
      </main>

      {/* Dual Document Viewer Modal (Visual Scan Image + Extracted Text) */}
      {selectedInspectDoc && (
        <DocumentDualViewerModal
          document={selectedInspectDoc}
          onClose={() => setSelectedInspectDoc(null)}
        />
      )}

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-4 px-6 text-center text-xs text-slate-500">
        MedResearch AI • Clinical Decision Support System • Hospital Management System
      </footer>

    </div>
  );
}
