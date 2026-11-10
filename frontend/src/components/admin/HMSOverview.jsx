import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  Bed, Users, Calendar, DollarSign, Activity, FileCheck,
  AlertTriangle, Clock, ChevronRight, CheckCircle2, Building,
  ArrowUpRight, HeartPulse, Stethoscope, ShieldAlert, Sparkles
} from 'lucide-react';

const API_BASE = '/api';

export default function HMSOverview({ onNavigate, onInspectDoc }) {
  const [overview, setOverview] = useState(null);
  const [beds, setBeds] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [pendingDocs, setPendingDocs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchHMSData();
  }, []);

  const fetchHMSData = async () => {
    setLoading(true);
    try {
      const [overRes, bedsRes, aptRes, pendingRes] = await Promise.all([
        axios.get(`${API_BASE}/hms/overview`).catch(() => ({ data: null })),
        axios.get(`${API_BASE}/hms/beds`).catch(() => ({ data: [] })),
        axios.get(`${API_BASE}/hms/appointments`).catch(() => ({ data: [] })),
        axios.get(`${API_BASE}/verification/pending`).catch(() => ({ data: [] }))
      ]);
      setOverview(overRes.data);
      setBeds(bedsRes.data || []);
      setAppointments(aptRes.data || []);
      setPendingDocs(pendingRes.data || []);
    } catch (err) {
      console.error('Failed to load HMS data:', err);
    } finally {
      setLoading(false);
    }
  };

  const occupiedBeds = beds.filter(b => b.status === 'Occupied').length;
  const availableBeds = beds.filter(b => b.status === 'Available').length;
  const occupancyRate = beds.length > 0 ? Math.round((occupiedBeds / beds.length) * 100) : 0;

  return (
    <div className="space-y-6">
      
      {/* Hospital Executive Banner */}
      <div className="bg-gradient-to-r from-[#0d5c4d] to-[#127a66] rounded-3xl p-6 sm:p-8 text-white shadow-lg relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 w-1/3 opacity-10 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-white to-transparent pointer-events-none" />
        
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-emerald-100 text-xs font-semibold backdrop-blur-md mb-3">
              <span className="w-2 h-2 rounded-full bg-emerald-300 animate-pulse" />
              Unified Hospital Operating System • Active Facility Hub
            </div>
            <h1 className="text-2xl sm:text-3xl font-serif font-bold tracking-tight text-white mb-2">
              St. Jude Memorial Hospital Management System
            </h1>
            <p className="text-emerald-100/90 text-sm max-w-2xl leading-relaxed">
              Real-time synchronization across Clinical Ingestion, Automated Document Segregation, 
              Ward Bed Allocations, Outpatient Consultations, and Patient Records.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <button
              onClick={() => onNavigate('segregation')}
              className="px-4 py-2.5 rounded-full bg-white text-[#0d5c4d] hover:bg-emerald-50 text-xs font-bold transition shadow-sm flex items-center gap-2"
            >
              <FileCheck className="w-4 h-4" />
              Document Segregation
              {pendingDocs.length > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-amber-500 text-white text-[10px]">
                  {pendingDocs.length} review
                </span>
              )}
            </button>
            <button
              onClick={() => onNavigate('beds')}
              className="px-4 py-2.5 rounded-full bg-[#0a463b] hover:bg-[#07362d] text-white text-xs font-bold transition border border-emerald-600/50 flex items-center gap-2"
            >
              <Bed className="w-4 h-4 text-emerald-300" />
              Ward Beds ({occupiedBeds}/{beds.length})
            </button>
            <button
              onClick={() => onNavigate('appointments')}
              className="px-4 py-2.5 rounded-full bg-[#0a463b] hover:bg-[#07362d] text-white text-xs font-bold transition border border-emerald-600/50 flex items-center gap-2"
            >
              <Calendar className="w-4 h-4 text-emerald-300" />
              OPD Queue
            </button>
          </div>
        </div>
      </div>

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Bed Occupancy Card */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-sm hover:border-slate-300 transition">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-2">
            <span>Bed Occupancy</span>
            <div className="w-8 h-8 rounded-xl bg-teal-50 text-[#0d5c4d] flex items-center justify-center">
              <Bed className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900 mb-1">{occupancyRate}%</div>
          <div className="flex items-center gap-2 text-xs text-slate-500 mb-2">
            <span className="font-semibold text-emerald-600">{availableBeds} Available</span>
            <span>•</span>
            <span>{occupiedBeds} Inpatients</span>
          </div>
          <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
            <div className="bg-[#0d5c4d] h-full rounded-full transition-all duration-500" style={{ width: `${occupancyRate}%` }} />
          </div>
        </div>

        {/* OPD & Appointments Card */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-sm hover:border-slate-300 transition">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-2">
            <span>Consultations Today</span>
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <Calendar className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900 mb-1">{appointments.length}</div>
          <div className="text-xs text-slate-500 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span>Active OPD queues operating across 4 departments</span>
          </div>
        </div>

        {/* Segregation Review Queue Card */}
        <div 
          onClick={() => onNavigate('segregation')}
          className="bg-white rounded-2xl p-5 border border-amber-200 shadow-sm hover:border-amber-300 transition cursor-pointer bg-gradient-to-br from-amber-50/30 to-white"
        >
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-2">
            <span className="text-amber-800 font-bold">Staff Review Queue</span>
            <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-amber-700 mb-1">
            {pendingDocs.length} <span className="text-xs font-normal text-slate-500">&lt; 75% Confidence</span>
          </div>
          <div className="text-xs text-amber-800 flex items-center justify-between">
            <span>Click to classify & segregate</span>
            <ChevronRight className="w-4 h-4 text-amber-600" />
          </div>
        </div>

        {/* Active Medical Staff */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-sm hover:border-slate-300 transition">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-2">
            <span>Medical Staff On Duty</span>
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-[#0d5c4d] flex items-center justify-center">
              <Stethoscope className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900 mb-1">
            {overview?.active_doctors || 3} <span className="text-xs font-normal text-slate-500">Doctors</span>
          </div>
          <div className="text-xs text-slate-500 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span>Medicine, Cardiology, Oncology on shift</span>
          </div>
        </div>

      </div>

      {/* Two Column Layout: Quick Bed Status & Active Consultations */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Ward Bed Quick Map */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-[#e8f5f1] text-[#0d5c4d] flex items-center justify-center">
                <Building className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Ward Bed Live Roster</h3>
                <p className="text-xs text-slate-500">ICU, Emergency, General Medicine & Oncology</p>
              </div>
            </div>
            <button
              onClick={() => onNavigate('beds')}
              className="text-xs font-bold text-[#0d5c4d] hover:underline flex items-center gap-1"
            >
              Manage Beds <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {beds.slice(0, 6).map((bed) => {
              const isOccupied = bed.status === 'Occupied';
              return (
                <div
                  key={bed.bed_number}
                  className={`p-3.5 rounded-2xl border transition ${
                    isOccupied 
                      ? 'bg-rose-50/40 border-rose-200 text-rose-950'
                      : bed.status === 'Cleaning'
                      ? 'bg-amber-50/40 border-amber-200 text-amber-950'
                      : 'bg-emerald-50/40 border-emerald-200 text-emerald-950'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-bold">{bed.bed_number}</span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      isOccupied 
                        ? 'bg-rose-100 text-rose-700' 
                        : bed.status === 'Cleaning'
                        ? 'bg-amber-100 text-amber-700'
                        : 'bg-emerald-100 text-emerald-700'
                    }`}>
                      {bed.status}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-600 truncate font-medium">
                    {bed.ward}
                  </div>
                  <div className="text-xs font-semibold mt-1 truncate">
                    {isOccupied ? bed.patient_name : 'Ready for Patient'}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Today's Consultations Feed */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                <Clock className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Today's Consultation Schedule</h3>
                <p className="text-xs text-slate-500">Live outpatient doctor appointments</p>
              </div>
            </div>
            <button
              onClick={() => onNavigate('appointments')}
              className="text-xs font-bold text-[#0d5c4d] hover:underline flex items-center gap-1"
            >
              View Schedule <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-3">
            {appointments.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">No scheduled appointments</div>
            ) : (
              appointments.slice(0, 4).map((apt) => (
                <div
                  key={apt.id}
                  className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-between hover:bg-slate-100/70 transition"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-white border border-slate-200 text-slate-700 flex items-center justify-center font-bold text-xs shrink-0">
                      {apt.appointment_time?.split('T')[1]?.slice(0, 5) || '10:00'}
                    </div>
                    <div>
                      <div className="text-xs font-bold text-slate-900">{apt.patient_name}</div>
                      <div className="text-[11px] text-slate-500">
                        {apt.doctor_name} • <span className="text-[#0d5c4d] font-semibold">{apt.department}</span>
                      </div>
                    </div>
                  </div>

                  <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${
                    apt.status === 'In Consultation'
                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                      : 'bg-slate-200 text-slate-700'
                  }`}>
                    {apt.status}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

      </div>

    </div>
  );
}
