import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  Activity, Upload, Users, FileText, Stethoscope,
  LogOut, Bell, Shield, ChevronRight, UserPlus, RefreshCw,
  Bed, Calendar, DollarSign, Folder, AlertTriangle
} from 'lucide-react';

import HMSOverview from '../components/admin/HMSOverview';
import DocumentSegregationHub from '../components/admin/DocumentSegregationHub';
import WardBedManagement from '../components/admin/WardBedManagement';
import AppointmentsManagement from '../components/admin/AppointmentsManagement';
import BillingInvoices from '../components/admin/BillingInvoices';
import PatientRegistry from '../components/admin/PatientRegistry';
import DoctorStaffRegistry from '../components/admin/DoctorStaffRegistry';
import DocumentBoard from '../components/admin/DocumentBoard';
import DocumentDualViewerModal from '../components/common/DocumentDualViewerModal';

const API_BASE = '/api';

const NAV_TABS = [
  { id: 'hms', label: 'Hospital Hub', icon: Activity },
  { id: 'segregation', label: 'Document Segregation', icon: Folder },
  { id: 'beds', label: 'Ward Beds', icon: Bed },
  { id: 'appointments', label: 'OPD Appointments', icon: Calendar },
  { id: 'patients', label: 'Patient Directory', icon: Users },
  { id: 'billing', label: 'Billing & Invoices', icon: DollarSign },
  { id: 'doctors', label: 'Medical Staff', icon: Stethoscope },
  { id: 'board', label: 'All Documents', icon: FileText },
];

export default function AdminApp({ currentUser, onLogout }) {
  const [activeTab, setActiveTab] = useState('hms');
  const [stats, setStats] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [patients, setPatients] = useState([]);
  const [pendingDocs, setPendingDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedInspectDoc, setSelectedInspectDoc] = useState(null);

  useEffect(() => {
    fetchAll();
  }, []);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [statsRes, docsRes, patientsRes, pendingRes] = await Promise.all([
        axios.get(`${API_BASE}/stats`).catch(() => ({ data: null })),
        axios.get(`${API_BASE}/documents`).catch(() => ({ data: [] })),
        axios.get(`${API_BASE}/patients`).catch(() => ({ data: [] })),
        axios.get(`${API_BASE}/verification/pending`).catch(() => ({ data: [] }))
      ]);
      setStats(statsRes.data);
      setDocuments(docsRes.data || []);
      setPatients(patientsRes.data || []);
      setPendingDocs(pendingRes.data || []);
    } catch (err) {
      console.error('Failed to load admin data:', err);
    } finally {
      setLoading(false);
    }
  };

  const reviewQueueCount = pendingDocs.length;

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 flex flex-col font-sans">
      
      {/* Top Navbar Header - MedResearch AI Forest Teal Theme */}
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
                <span className="hidden sm:inline-block text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-[#0d5c4d] border border-emerald-200">
                  HospitalDocAI HMS
                </span>
              </div>
            </div>
          </div>

          {/* Center: Navigation Links */}
          <nav className="hidden lg:flex items-center gap-1 text-xs font-semibold text-slate-600">
            {NAV_TABS.map(({ id, label, icon: TabIcon }) => (
              <button
                key={id}
                onClick={() => setActiveTab(id)}
                className={`px-3 py-1.5 rounded-full transition flex items-center gap-1.5 relative ${
                  activeTab === id
                    ? 'bg-[#e8f5f1] text-[#0d5c4d] font-bold shadow-xs'
                    : 'hover:text-slate-900 hover:bg-slate-100/80'
                }`}
              >
                <TabIcon className="w-3.5 h-3.5" />
                <span>{label}</span>
                {id === 'segregation' && reviewQueueCount > 0 && (
                  <span className="ml-0.5 px-1.5 py-0.2 rounded-full bg-amber-500 text-white text-[9px] font-bold animate-pulse">
                    {reviewQueueCount}
                  </span>
                )}
              </button>
            ))}
          </nav>

          {/* Right: Actions, Role Badge & Launch Workspace Button */}
          <div className="flex items-center gap-3 shrink-0">
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-100 border border-slate-200 text-xs">
              <Shield className="w-3.5 h-3.5 text-[#0d5c4d]" />
              <span className="font-semibold text-slate-800">{currentUser?.full_name?.split(' ')[0] || 'Admin'}</span>
              <span className="text-[10px] px-1.5 py-0.2 bg-emerald-100 text-[#0d5c4d] rounded-md font-bold">Admin</span>
            </div>

            <button
              onClick={() => setActiveTab('segregation')}
              className="flex items-center gap-2 bg-[#0d5c4d] hover:bg-[#09473b] text-white text-xs font-semibold px-4 sm:px-5 py-2 sm:py-2.5 rounded-full shadow-sm hover:shadow transition"
            >
              <Upload className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Segregate Document</span>
              <span className="sm:hidden">Ingest</span>
            </button>

            <button
              onClick={onLogout}
              className="text-slate-400 hover:text-red-600 p-2 rounded-lg hover:bg-slate-100 transition"
              title="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>

        </div>

        {/* Horizontal Navigation for smaller screens */}
        <div className="flex lg:hidden overflow-x-auto px-4 py-2 border-t border-slate-100 gap-1.5 bg-slate-50/50 scrollbar-none">
          {NAV_TABS.map(({ id, label, icon: TabIcon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition flex items-center gap-1.5 ${
                activeTab === id
                  ? 'bg-[#0d5c4d] text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-200'
              }`}
            >
              <TabIcon className="w-3.5 h-3.5" />
              <span>{label}</span>
              {id === 'segregation' && reviewQueueCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-amber-400 text-slate-900 text-[9px] font-bold">
                  {reviewQueueCount}
                </span>
              )}
            </button>
          ))}
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8">
        
        {/* Tab 1: Comprehensive Hospital Hub */}
        {activeTab === 'hms' && (
          <HMSOverview
            onNavigate={setActiveTab}
            onInspectDoc={setSelectedInspectDoc}
          />
        )}

        {/* Tab 2: Document Segregation & Ingestion Hub */}
        {activeTab === 'segregation' && (
          <DocumentSegregationHub
            onInspectDoc={setSelectedInspectDoc}
            onDataRefresh={fetchAll}
          />
        )}

        {/* Tab 3: Ward Bed Management */}
        {activeTab === 'beds' && (
          <WardBedManagement
            onInspectPatient={(pid) => setActiveTab('patients')}
          />
        )}

        {/* Tab 4: Appointments & OPD Queue */}
        {activeTab === 'appointments' && (
          <AppointmentsManagement />
        )}

        {/* Tab 5: Patient Directory & Records */}
        {activeTab === 'patients' && (
          <PatientRegistry
            patients={patients}
            documents={documents}
            onPatientCreated={fetchAll}
            onRefresh={fetchAll}
            onInspectDoc={setSelectedInspectDoc}
          />
        )}

        {/* Tab 6: Billing & Invoices */}
        {activeTab === 'billing' && (
          <BillingInvoices />
        )}

        {/* Tab 7: Medical Staff Registry */}
        {activeTab === 'doctors' && (
          <DoctorStaffRegistry />
        )}

        {/* Tab 8: Document Board */}
        {activeTab === 'board' && (
          <DocumentBoard
            documents={documents}
            patients={patients}
            onRefresh={fetchAll}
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
        HospitalDocAI • Complete Hospital Operating System with Bio_ClinicalBERT & RapidOCR Document Segregation Engine
      </footer>

    </div>
  );
}
