import React, { useState, useEffect } from 'react';
import {
  LineChart, Line, AreaChart, Area, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine
} from 'recharts';
import { TrendingUp, Activity, CheckCircle, AlertTriangle, User } from 'lucide-react';
import axios from 'axios';

const API_BASE = '/api';

export default function HistoricalTrends({ patientId = 'PAT-001', patientName = 'Eleanor Vance' }) {
  const [trendData, setTrendData] = useState(null);
  const [selectedTest, setSelectedTest] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    fetchTrends(patientId);
  }, [patientId]);

  const fetchTrends = async (pid) => {
    setIsLoading(true);
    try {
      const res = await axios.get(`${API_BASE}/trends/${pid}`);
      setTrendData(res.data);
      if (res.data?.available_tests?.length > 0) {
        // Default to Fasting Blood Glucose or first test
        const defaultTest = res.data.available_tests.find(t => t.includes('Glucose')) || res.data.available_tests[0];
        setSelectedTest(defaultTest);
      }
    } catch (err) {
      console.error('Failed to fetch patient lab trends:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const timeline = trendData?.timeline_data || [];
  const testMeta = (trendData?.test_metadata && selectedTest) ? trendData.test_metadata[selectedTest] : null;

  // Filter timeline points that contain the selected test
  const chartPoints = timeline
    .filter(pt => pt[selectedTest] !== undefined)
    .map(pt => ({
      date: pt.date,
      value: pt[selectedTest],
      ref_min: testMeta?.ref_min,
      ref_max: testMeta?.ref_max
    }));

  return (
    <div className="bg-slate-900/60 p-5 rounded-2xl border border-slate-800 shadow-md space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
        <div className="flex items-center space-x-3">
          <div className="w-9 h-9 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white flex items-center space-x-2">
              <span>Historical Laboratory Longitudinal Trends</span>
            </h3>
            <p className="text-xs text-slate-400 flex items-center space-x-1.5">
              <User className="w-3.5 h-3.5 text-cyan-400" />
              <span>Patient: <strong className="text-slate-200">{patientName}</strong> ({patientId})</span>
            </p>
          </div>
        </div>

        {testMeta?.trend_direction && (
          <div className="flex items-center space-x-2 px-3 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-xs">
            <span className="text-slate-400">Trajectory:</span>
            <span className="font-semibold text-cyan-400">{testMeta.trend_direction}</span>
          </div>
        )}
      </div>

      {/* Available Tests Selector Pills */}
      {trendData?.available_tests?.length > 0 && (
        <div>
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-2">
            Select Analyte for Longitudinal Trajectory:
          </span>
          <div className="flex flex-wrap gap-2">
            {trendData.available_tests.map((testName) => {
              const isSelected = selectedTest === testName;
              return (
                <button
                  key={testName}
                  onClick={() => setSelectedTest(testName)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                    isSelected
                      ? 'bg-cyan-500 text-white font-semibold shadow-md shadow-cyan-500/20'
                      : 'bg-slate-800/80 text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                  }`}
                >
                  {testName}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Recharts Chart View */}
      {selectedTest && chartPoints.length > 0 ? (
        <div className="space-y-2">
          {/* Reference Interval Pill */}
          <div className="flex items-center justify-between text-xs text-slate-400 px-1">
            <span>
              Observed analyte: <strong className="text-white">{selectedTest}</strong> ({testMeta?.unit || ''})
            </span>
            {testMeta?.reference_range && (
              <span className="bg-slate-800/80 px-2 py-0.5 rounded text-[11px] border border-slate-700">
                Biological Normal: {testMeta.reference_range}
              </span>
            )}
          </div>

          <div className="h-64 w-full bg-slate-950/40 rounded-xl p-3 border border-slate-800">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartPoints} margin={{ top: 15, right: 20, left: -10, bottom: 5 }}>
                <defs>
                  <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#06b6d4" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="date" stroke="#64748b" tick={{ fontSize: 11 }} />
                <YAxis stroke="#64748b" tick={{ fontSize: 11 }} domain={['dataMin - 10', 'dataMax + 10']} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    border: '1px solid #334155',
                    borderRadius: '8px',
                    fontSize: '12px'
                  }}
                  formatter={(val) => [`${val} ${testMeta?.unit || ''}`, selectedTest]}
                  labelFormatter={(lbl) => `Collection Date: ${lbl}`}
                />
                {testMeta?.ref_max && (
                  <ReferenceLine
                    y={testMeta.ref_max}
                    stroke="#f59e0b"
                    strokeDasharray="4 4"
                    label={{ value: `Max: ${testMeta.ref_max}`, fill: '#f59e0b', fontSize: 10, position: 'right' }}
                  />
                )}
                {testMeta?.ref_min && (
                  <ReferenceLine
                    y={testMeta.ref_min}
                    stroke="#06b6d4"
                    strokeDasharray="4 4"
                    label={{ value: `Min: ${testMeta.ref_min}`, fill: '#06b6d4', fontSize: 10, position: 'right' }}
                  />
                )}
                <Area
                  type="monotone"
                  dataKey="value"
                  stroke="#06b6d4"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#colorValue)"
                  dot={{ r: 4, fill: '#06b6d4', stroke: '#0891b2', strokeWidth: 2 }}
                  activeDot={{ r: 6, fill: '#38bdf8' }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      ) : (
        <div className="py-12 text-center text-slate-500 text-xs">
          {isLoading
            ? 'Compiling historical laboratory records...'
            : 'No longitudinal laboratory reports recorded yet for this patient profile.'}
        </div>
      )}
    </div>
  );
}
