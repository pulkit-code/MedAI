import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  CreditCard, Plus, CheckCircle2, Clock, DollarSign,
  Receipt, User, RefreshCw, FileText, Download, ShieldCheck
} from 'lucide-react';

const API_BASE = '/api';

export default function BillingInvoices() {
  const [invoices, setInvoices] = useState([]);
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Form State
  const [billPatientId, setBillPatientId] = useState('');
  const [items, setItems] = useState([
    { description: 'Clinical Laboratory Panel', quantity: 1, unit_price: 150.0 },
    { description: 'Diagnostic Radiology / PET-CT Scan', quantity: 1, unit_price: 450.0 }
  ]);
  const [paymentMethod, setPaymentMethod] = useState('Credit Card');
  const [actionLoading, setActionLoading] = useState(false);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [invRes, ptsRes] = await Promise.all([
        axios.get(`${API_BASE}/hms/invoices`),
        axios.get(`${API_BASE}/patients`)
      ]);
      setInvoices(invRes.data || []);
      const pts = ptsRes.data || [];
      setPatients(pts);
      if (pts.length > 0) setBillPatientId(pts[0].patient_id);
    } catch (err) {
      console.error('Failed to load invoices:', err);
    } finally {
      setLoading(false);
    }
  };

  const handlePayInvoice = async (invoiceId) => {
    try {
      await axios.patch(`${API_BASE}/hms/invoices/${invoiceId}/pay?payment_method=Credit Card`);
      setFeedback({ type: 'success', text: `Invoice ${invoiceId} marked as Paid!` });
      await fetchData();
    } catch (err) {
      setFeedback({ type: 'error', text: 'Payment failed: ' + err.message });
    } finally {
      setTimeout(() => setFeedback(null), 4000);
    }
  };

  const handleAddItem = () => {
    setItems([...items, { description: 'Hospital Ward / Care Charge', quantity: 1, unit_price: 100.0 }]);
  };

  const handleRemoveItem = (idx) => {
    setItems(items.filter((_, i) => i !== idx));
  };

  const handleItemChange = (idx, field, val) => {
    const next = [...items];
    next[idx][field] = field === 'description' ? val : parseFloat(val) || 0;
    setItems(next);
  };

  const subtotal = items.reduce((acc, it) => acc + (it.unit_price * it.quantity), 0);
  const tax = Math.round(subtotal * 0.05 * 100) / 100;
  const total = Math.round((subtotal + tax) * 100) / 100;

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    setActionLoading(true);
    try {
      const formattedItems = items.map(it => ({
        ...it,
        total: it.unit_price * it.quantity
      }));
      await axios.post(`${API_BASE}/hms/invoices`, {
        patient_id: billPatientId,
        items: formattedItems,
        payment_method: paymentMethod
      });
      setFeedback({ type: 'success', text: 'Hospital Invoice generated successfully!' });
      setShowCreateModal(false);
      await fetchData();
    } catch (err) {
      setFeedback({ type: 'error', text: 'Failed to create invoice: ' + (err.response?.data?.detail || err.message) });
    } finally {
      setActionLoading(false);
      setTimeout(() => setFeedback(null), 5000);
    }
  };

  const filteredInvoices = statusFilter === 'ALL'
    ? invoices
    : invoices.filter(i => i.payment_status === statusFilter);

  const totalPaidRevenue = invoices
    .filter(i => i.payment_status === 'Paid')
    .reduce((acc, i) => acc + (i.total_amount || 0), 0);

  const pendingRevenue = invoices
    .filter(i => i.payment_status !== 'Paid')
    .reduce((acc, i) => acc + (i.total_amount || 0), 0);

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

      {/* Header with Revenue Overview */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h2 className="text-xl font-serif font-bold text-slate-900">Hospital Billing & Financial Invoicing</h2>
          <p className="text-xs text-slate-500">Diagnostic tests, inpatient bed charges, pharmacy, and consultation fee billing.</p>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className="text-right">
            <div className="text-[10px] uppercase font-bold text-slate-400">Paid Collections</div>
            <div className="text-lg font-bold text-emerald-600">${totalPaidRevenue.toFixed(2)}</div>
          </div>
          <div className="h-8 w-px bg-slate-200" />
          <div className="text-right">
            <div className="text-[10px] uppercase font-bold text-slate-400">Pending Receivables</div>
            <div className="text-lg font-bold text-amber-600">${pendingRevenue.toFixed(2)}</div>
          </div>

          <button
            onClick={() => setShowCreateModal(true)}
            className="px-4 py-2.5 rounded-full bg-[#0d5c4d] hover:bg-[#0a463b] text-white text-xs font-bold transition flex items-center gap-2 shadow-xs ml-2"
          >
            <Plus className="w-4 h-4" /> Create Bill
          </button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2">
        {['ALL', 'Paid', 'Pending', 'Insurance Processing'].map((st) => (
          <button
            key={st}
            onClick={() => setStatusFilter(st)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition ${
              statusFilter === st
                ? 'bg-[#0d5c4d] text-white shadow-xs'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      {/* Invoices List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredInvoices.map((inv) => {
          const isPaid = inv.payment_status === 'Paid';

          return (
            <div
              key={inv.invoice_id}
              className="bg-white rounded-3xl p-5 border border-slate-200/90 shadow-sm hover:border-slate-300 transition flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-3">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center font-bold text-xs">
                      <Receipt className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-slate-900">{inv.invoice_id}</div>
                      <div className="text-[10px] text-slate-400">{inv.date}</div>
                    </div>
                  </div>

                  <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                    isPaid ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                  }`}>
                    {inv.payment_status}
                  </span>
                </div>

                <div className="mb-3">
                  <div className="text-xs font-bold text-slate-800">{inv.patient_name}</div>
                  <div className="text-[10px] text-slate-400 font-mono">Patient UHID: {inv.patient_id}</div>
                </div>

                {/* Line Items */}
                <div className="space-y-1.5 bg-slate-50 p-3 rounded-2xl border border-slate-100 mb-3">
                  {inv.items?.map((it, idx) => (
                    <div key={idx} className="flex items-center justify-between text-xs">
                      <span className="text-slate-600 truncate max-w-[200px]">{it.description}</span>
                      <span className="font-semibold text-slate-800">${(it.total || it.unit_price || 0).toFixed(2)}</span>
                    </div>
                  ))}
                  <div className="pt-2 border-t border-slate-200/60 flex items-center justify-between text-xs font-bold text-slate-900">
                    <span>Total Amount:</span>
                    <span className="text-sm text-[#0d5c4d]">${(inv.total_amount || 0).toFixed(2)}</span>
                  </div>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-between">
                <span className="text-[10px] text-slate-400 font-medium">
                  Method: {inv.payment_method || 'Cash / Card'}
                </span>

                {!isPaid && (
                  <button
                    onClick={() => handlePayInvoice(inv.invoice_id)}
                    className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition flex items-center gap-1 shadow-xs"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Mark Paid
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Generate Bill Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">Generate Hospital Bill</h3>
              <button onClick={() => setShowCreateModal(false)} className="text-slate-400 hover:text-slate-600">✕</button>
            </div>

            <form onSubmit={handleCreateSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Select Patient:</label>
                <select
                  value={billPatientId}
                  onChange={(e) => setBillPatientId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 text-xs font-semibold text-slate-900 focus:ring-2 focus:ring-[#0d5c4d] outline-none"
                >
                  {patients.map(p => (
                    <option key={p.patient_id} value={p.patient_id}>
                      {p.full_name || p.name} ({p.patient_id})
                    </option>
                  ))}
                </select>
              </div>

              {/* Items Table */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-bold text-slate-700">Billable Procedures & Services:</label>
                  <button
                    type="button"
                    onClick={handleAddItem}
                    className="text-xs font-bold text-[#0d5c4d] hover:underline"
                  >
                    + Add Item
                  </button>
                </div>

                <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
                  {items.map((it, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={it.description}
                        onChange={(e) => handleItemChange(idx, 'description', e.target.value)}
                        className="flex-1 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-800"
                        placeholder="Service name"
                      />
                      <input
                        type="number"
                        value={it.unit_price}
                        onChange={(e) => handleItemChange(idx, 'unit_price', e.target.value)}
                        className="w-20 px-2 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 text-right"
                        placeholder="Price"
                      />
                      {items.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveItem(idx)}
                          className="text-slate-400 hover:text-rose-600 text-xs font-bold px-1"
                        >
                          ✕
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Totals Summary */}
              <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100 text-xs space-y-1">
                <div className="flex justify-between text-slate-500">
                  <span>Subtotal:</span>
                  <span>${subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-slate-500">
                  <span>Facility Tax (5%):</span>
                  <span>${tax.toFixed(2)}</span>
                </div>
                <div className="flex justify-between font-bold text-slate-900 pt-1 border-t border-slate-200">
                  <span>Total Amount:</span>
                  <span className="text-[#0d5c4d] text-sm">${total.toFixed(2)}</span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Payment Method / Billing Route:</label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 text-xs font-semibold text-slate-900 focus:ring-2 focus:ring-[#0d5c4d] outline-none"
                >
                  <option value="Credit Card">Credit / Debit Card</option>
                  <option value="Cash / POS">Cash / Front Desk POS</option>
                  <option value="Insurance Claim (TPA)">Insurance Claim (Pre-Authorized TPA)</option>
                  <option value="Corporate Account">Corporate Healthcare Account</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-5 py-2 rounded-xl bg-[#0d5c4d] text-white text-xs font-bold hover:bg-[#0a463b] transition disabled:opacity-50"
                >
                  {actionLoading ? 'Generating...' : 'Issue Invoice'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
