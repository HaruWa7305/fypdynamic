import React, { useState, useEffect } from 'react';
import { 
  Search, 
  CheckCircle2, 
  AlertTriangle, 
  Clock, 
  DollarSign, 
  X,
  CreditCard,
  Edit2,
  Save,
  RefreshCw
} from 'lucide-react';

export default function Customers() {
  const [customers, setCustomers] = useState([]);
  const [availablePlans, setAvailablePlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [planFilter, setPlanFilter] = useState('All');
  const [segmentFilter, setSegmentFilter] = useState('All');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('All');

  // View Details Modal State
  const [selectedCustomerId, setSelectedCustomerId] = useState(null);
  const [customerModalData, setCustomerModalData] = useState(null);
  const [modalLoading, setModalLoading] = useState(false);

  // Edit Customer Modal State
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  const fetchCustomers = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('retainly_token');
      const params = new URLSearchParams();
      if (search) params.append('search', search);
      if (statusFilter !== 'All') params.append('status', statusFilter);
      if (planFilter !== 'All') params.append('plan', planFilter);
      if (segmentFilter !== 'All') params.append('segment', segmentFilter);
      if (paymentStatusFilter !== 'All') params.append('paymentStatus', paymentStatusFilter);

      const res = await fetch(`/api/customers?${params.toString()}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      setCustomers(data.customers || []);
      if (data.plans) setAvailablePlans(data.plans);
    } catch (err) {
      console.error('Error fetching customers:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, [search, statusFilter, planFilter, segmentFilter, paymentStatusFilter]);

  const handleOpenDetails = async (customerId) => {
    setSelectedCustomerId(customerId);
    setModalLoading(true);
    try {
      const token = localStorage.getItem('retainly_token');
      const res = await fetch(`/api/customers/${customerId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      setCustomerModalData(data);
    } catch (err) {
      console.error('Error fetching customer detail:', err);
    } finally {
      setModalLoading(false);
    }
  };

  const handleOpenEdit = (customer) => {
    setEditingCustomer({
      customer_id: customer.customer_id,
      customer_name: customer.customer_name,
      email: customer.email,
      plan_name: customer.plan_name || availablePlans[0]?.plan_name || 'Standard',
      status: customer.status || 'Active'
    });
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingCustomer) return;
    setSavingEdit(true);
    try {
      const token = localStorage.getItem('retainly_token');
      const res = await fetch(`/api/customers/${editingCustomer.customer_id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(editingCustomer)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update customer');

      setToastMessage(`Customer ${editingCustomer.customer_id} updated successfully!`);
      setTimeout(() => setToastMessage(''), 4000);
      setEditingCustomer(null);
      fetchCustomers();
    } catch (err) {
      alert(err.message);
    } finally {
      setSavingEdit(false);
    }
  };

  // Color-coded Segment Badge
  const segmentBadge = (segment) => {
    const map = {
      Loyal: 'bg-emerald-50 text-emerald-800 border-emerald-200',
      Active: 'bg-blue-50 text-blue-800 border-blue-200',
      'At Risk': 'bg-amber-50 text-amber-800 border-amber-200',
      Inactive: 'bg-rose-50 text-rose-800 border-rose-200',
      New: 'bg-purple-50 text-purple-800 border-purple-200',
    };
    return (
      <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${map[segment] || 'bg-slate-100 text-slate-700'}`}>
        {segment}
      </span>
    );
  };

  // Payment Status Badge
  const paymentBadge = (status) => {
    if (status === 'Paid') {
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800">
          <CheckCircle2 className="w-3 h-3 mr-1" />
          Paid
        </span>
      );
    }
    if (status === 'Failed') {
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-rose-100 text-rose-800">
          <AlertTriangle className="w-3 h-3 mr-1" />
          Failed
        </span>
      );
    }
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-800">
        <Clock className="w-3 h-3 mr-1" />
        Pending
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Toast Alert */}
      {toastMessage && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium flex items-center space-x-2 animate-in fade-in">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Search & Filter Bar */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          
          {/* Search Box */}
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, email, or Customer ID..."
              className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-10 pr-4 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:bg-white transition"
            />
          </div>

          {/* Filter Dropdowns */}
          <div className="flex flex-wrap items-center gap-3">
            {/* Plan Filter */}
            <div className="flex items-center space-x-1.5 text-xs text-slate-600">
              <span className="font-medium text-slate-500">Plan:</span>
              <select
                value={planFilter}
                onChange={(e) => setPlanFilter(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:outline-none focus:border-blue-500"
              >
                <option value="All">All Plans</option>
                {availablePlans.map(p => (
                  <option key={p.plan_id} value={p.plan_name}>
                    {p.plan_name} (${Number(p.monthly_price).toFixed(2)})
                  </option>
                ))}
              </select>
            </div>

            {/* Segment Filter */}
            <div className="flex items-center space-x-1.5 text-xs text-slate-600">
              <span className="font-medium text-slate-500">Segment:</span>
              <select
                value={segmentFilter}
                onChange={(e) => setSegmentFilter(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:outline-none focus:border-blue-500"
              >
                <option value="All">All Segments</option>
                <option value="Loyal">Loyal</option>
                <option value="Active">Active</option>
                <option value="At Risk">At Risk</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>

            {/* Payment Status Filter */}
            <div className="flex items-center space-x-1.5 text-xs text-slate-600">
              <span className="font-medium text-slate-500">Payment:</span>
              <select
                value={paymentStatusFilter}
                onChange={(e) => setPaymentStatusFilter(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:outline-none focus:border-blue-500"
              >
                <option value="All">All Payments</option>
                <option value="Paid">Paid</option>
                <option value="Failed">Failed</option>
                <option value="Pending">Pending</option>
              </select>
            </div>

            {/* Account Status Filter */}
            <div className="flex items-center space-x-1.5 text-xs text-slate-600">
              <span className="font-medium text-slate-500">Status:</span>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:outline-none focus:border-blue-500"
              >
                <option value="All">All Statuses</option>
                <option value="Active">Active</option>
                <option value="At Risk">At Risk</option>
                <option value="Cancelled">Cancelled</option>
              </select>
            </div>

            <button
              onClick={fetchCustomers}
              className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-500 hover:text-slate-800 transition"
              title="Refresh Customers"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Customers Data Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase font-semibold text-[11px] tracking-wider">
              <tr>
                <th className="py-3.5 px-4">Customer ID</th>
                <th className="py-3.5 px-4">Name</th>
                <th className="py-3.5 px-4">Email</th>
                <th className="py-3.5 px-4">Plan</th>
                <th className="py-3.5 px-4">Monthly Price</th>
                <th className="py-3.5 px-4">Tenure (Months)</th>
                <th className="py-3.5 px-4">Engagement Score</th>
                <th className="py-3.5 px-4">Payment Status</th>
                <th className="py-3.5 px-4">Current Segment</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan="10" className="py-12 text-center text-slate-400">
                    <div className="inline-block w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mb-2" />
                    <div>Loading customers...</div>
                  </td>
                </tr>
              ) : customers.length === 0 ? (
                <tr>
                  <td colSpan="10" className="py-12 text-center text-slate-500">
                    No customers match your filter criteria.
                  </td>
                </tr>
              ) : (
                customers.map((c) => {
                  const scoreVal = c.engagement_score ?? 0;
                  return (
                    <tr key={c.customer_id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-4 font-mono font-semibold text-blue-600">
                        {c.customer_id}
                      </td>
                      <td className="py-3.5 px-4 font-bold text-slate-900">
                        {c.customer_name}
                      </td>
                      <td className="py-3.5 px-4 text-slate-500">
                        {c.email}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="font-semibold text-slate-800">{c.plan_name || '-'}</span>
                      </td>
                      <td className="py-3.5 px-4 font-medium text-slate-700">
                        {c.monthly_price != null ? `$${Number(c.monthly_price).toFixed(2)}` : '-'}
                      </td>
                      <td className="py-3.5 px-4 font-medium text-slate-800">
                        {c.subscription_tenure || 1} mo
                      </td>
                      <td className="py-3.5 px-4 min-w-[140px]">
                        <div className="flex items-center space-x-2">
                          <div className="w-16 bg-slate-100 rounded-full h-2 overflow-hidden flex-shrink-0">
                            <div 
                              className={`h-full rounded-full transition-all duration-300 ${
                                scoreVal >= 70 ? 'bg-emerald-500' :
                                scoreVal >= 40 ? 'bg-blue-500' : 'bg-rose-500'
                              }`}
                              style={{ width: `${Math.min(100, Math.max(0, scoreVal))}%` }}
                            />
                          </div>
                          <span className="font-bold text-slate-800">{scoreVal}%</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        {paymentBadge(c.payment_status)}
                      </td>
                      <td className="py-3.5 px-4">
                        {segmentBadge(c.segment_name || 'Active')}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end space-x-2">
                          <button
                            onClick={() => handleOpenDetails(c.customer_id)}
                            className="px-2.5 py-1 rounded-md border border-slate-200 text-slate-700 hover:text-blue-600 hover:border-blue-300 hover:bg-blue-50/50 text-[11px] font-semibold transition"
                          >
                            View Details
                          </button>
                          <span className="text-slate-300">|</span>
                          <button
                            onClick={() => handleOpenEdit(c)}
                            className="px-2.5 py-1 rounded-md text-blue-600 hover:bg-blue-50 text-[11px] font-semibold transition flex items-center gap-1"
                          >
                            <Edit2 className="w-3 h-3" />
                            <span>Edit</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Directory Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <span>Showing <strong>{customers.length}</strong> subscriber records</span>
        </div>
      </div>

      {/* ======================================================== */}
      {/* MODAL 1: VIEW DETAILS MODAL                              */}
      {/* ======================================================== */}
      {selectedCustomerId && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
            {modalLoading ? (
              <div className="p-12 text-center text-slate-500">
                <div className="w-8 h-8 border-3 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
                <p className="text-sm">Loading customer details...</p>
              </div>
            ) : customerModalData?.customer ? (
              <div>
                <div className="p-6 bg-slate-900 text-white rounded-t-2xl flex items-center justify-between">
                  <div>
                    <span className="text-xs font-mono text-blue-400 bg-blue-900/50 px-2 py-0.5 rounded">
                      {customerModalData.customer.customer_id}
                    </span>
                    <h3 className="text-xl font-bold mt-1 text-white">
                      {customerModalData.customer.customer_name}
                    </h3>
                    <p className="text-xs text-slate-300">{customerModalData.customer.email}</p>
                  </div>
                  <button
                    onClick={() => setSelectedCustomerId(null)}
                    className="text-slate-400 hover:text-white p-2 rounded-lg hover:bg-slate-800 transition"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="p-6 space-y-6">
                  <div className="grid grid-cols-3 gap-3">
                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                      <span className="text-[11px] text-slate-500 block uppercase font-medium">Plan</span>
                      <span className="text-sm font-bold text-slate-900">{customerModalData.customer.plan_name}</span>
                      <span className="text-xs text-blue-600 block">${customerModalData.customer.monthly_price} / mo</span>
                    </div>

                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                      <span className="text-[11px] text-slate-500 block uppercase font-medium">Tenure</span>
                      <span className="text-sm font-bold text-slate-900">{customerModalData.customer.subscription_tenure} Months</span>
                      <span className="text-xs text-slate-500 block">Since {customerModalData.customer.registration_date}</span>
                    </div>

                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                      <span className="text-[11px] text-slate-500 block uppercase font-medium">Engagement Score</span>
                      <span className="text-sm font-bold text-emerald-600">{customerModalData.customer.engagement_score}%</span>
                      <span className="text-xs text-slate-500 block">Segment: {customerModalData.customer.segment_name}</span>
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-100 text-xs text-slate-700">
                    <strong className="text-blue-900 block mb-0.5">Segment Classification Note:</strong>
                    {customerModalData.customer.segment_reason || 'Calculated from subscription tenure and engagement score'}
                  </div>

                  <div>
                    <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                      <CreditCard className="w-4 h-4 text-blue-600" />
                      <span>Payment History</span>
                    </h4>
                    <div className="border border-slate-200 rounded-xl overflow-hidden">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50 text-slate-600 text-[11px] font-semibold border-b border-slate-200">
                          <tr>
                            <th className="py-2 px-3">Payment ID</th>
                            <th className="py-2 px-3">Date</th>
                            <th className="py-2 px-3">Amount</th>
                            <th className="py-2 px-3">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {customerModalData.payments?.length > 0 ? (
                            customerModalData.payments.map((p) => (
                              <tr key={p.payment_id}>
                                <td className="py-2 px-3 font-mono text-slate-600">{p.payment_id}</td>
                                <td className="py-2 px-3 text-slate-700">{p.payment_date}</td>
                                <td className="py-2 px-3 font-semibold text-slate-900">${Number(p.amount).toFixed(2)}</td>
                                <td className="py-2 px-3">
                                  {p.payment_status === 'Paid' ? (
                                    <span className="text-emerald-700 font-semibold">Paid</span>
                                  ) : (
                                    <span className="text-rose-600 font-semibold">{p.payment_status}</span>
                                  )}
                                </td>
                              </tr>
                            ))
                          ) : (
                            <tr>
                              <td colSpan="4" className="py-3 px-3 text-center text-slate-400">No payment records found</td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {customerModalData.recommendations?.length > 0 && (
                    <div>
                      <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                        <DollarSign className="w-4 h-4 text-emerald-600" />
                        <span>Active Pricing Recommendations</span>
                      </h4>
                      <div className="space-y-2">
                        {customerModalData.recommendations.map((r) => (
                          <div key={r.recommendation_id} className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between text-xs">
                            <div>
                              <span className="font-semibold text-slate-900 block">{r.recommendation_type}</span>
                              <span className="text-slate-500">
                                Discount: {(r.discount_rate * 100).toFixed(0)}% &bull; Suggested Rate: <strong className="text-emerald-700">${Number(r.recommended_price).toFixed(2)}/mo</strong>
                              </span>
                            </div>
                            <div className="text-right">
                              <span className="text-blue-600 font-semibold block">Est. Retention: {r.estimated_retention_rate || 90}%</span>
                              <span className="text-[11px] text-slate-400">Est. 1-Yr Rev: ${r.estimated_revenue || (Number(r.recommended_price) * 12).toFixed(2)}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="pt-4 border-t border-slate-100 flex justify-end">
                    <button
                      onClick={() => setSelectedCustomerId(null)}
                      className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-xs font-semibold transition"
                    >
                      Close
                    </button>
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL 2: EDIT CUSTOMER MODAL                             */}
      {/* ======================================================== */}
      {editingCustomer && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full border border-slate-200 p-6 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">
                Edit Customer ({editingCustomer.customer_id})
              </h3>
              <button 
                onClick={() => setEditingCustomer(null)}
                className="text-slate-400 hover:text-slate-700 p-1 rounded"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={editingCustomer.customer_name}
                  onChange={(e) => setEditingCustomer({ ...editingCustomer, customer_name: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  value={editingCustomer.email}
                  onChange={(e) => setEditingCustomer({ ...editingCustomer, email: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Subscription Plan</label>
                <select
                  value={editingCustomer.plan_name}
                  onChange={(e) => setEditingCustomer({ ...editingCustomer, plan_name: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:border-blue-500"
                >
                  {availablePlans.length > 0 ? (
                    availablePlans.map(p => (
                      <option key={p.plan_id} value={p.plan_name}>
                        {p.plan_name} (${Number(p.monthly_price).toFixed(2)}/mo)
                      </option>
                    ))
                  ) : (
                    <>
                      <option value="Basic">Basic ($29.60/mo)</option>
                      <option value="Standard">Standard ($59.80/mo)</option>
                      <option value="Premium">Premium ($99.90/mo)</option>
                    </>
                  )}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Subscription Status</label>
                <select
                  value={editingCustomer.status}
                  onChange={(e) => setEditingCustomer({ ...editingCustomer, status: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:border-blue-500"
                >
                  <option value="Active">Active</option>
                  <option value="At Risk">At Risk</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setEditingCustomer(null)}
                  className="px-4 py-2 border border-slate-200 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="px-4 py-2 rounded-lg text-white text-xs font-semibold shadow-sm transition flex items-center space-x-1.5 disabled:opacity-50"
                  style={{ backgroundColor: '#2541B2' }}
                >
                  {savingEdit ? (
                    <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <>
                      <Save className="w-3.5 h-3.5" />
                      <span>Save Changes</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
