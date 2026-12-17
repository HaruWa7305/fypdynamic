import React, { useState, useEffect } from 'react';
import {
  Tag,
  CheckCircle2,
  DollarSign,
  TrendingUp,
  Search,
  RefreshCw,
  Check,
  Users,
  X,
  History,
  ShieldCheck,
  Zap,
  AlertTriangle,
  Settings as SettingsIcon,
  FileText
} from 'lucide-react';

export default function Recommendations({ onNavigateTo }) {
  const [recommendations, setRecommendations] = useState([]);
  const [autoSettings, setAutoSettings] = useState({
    autoApplyEnabled: false,
    autoApplyMaxDiscount: 20,
    autoGenerateAuditReport: true
  });
  const [auditSummary, setAuditSummary] = useState({
    totalLogs: 0,
    autoApplied: 0,
    manuallyApplied: 0,
    skippedCap: 0
  });
  const [kpis, setKpis] = useState({
    totalRecommendations: 0,
    projectedMonthlyRevenueSaved: 0,
    customersTargeted: 0,
    estimatedChurnReduction: 4.8
  });
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [runningAuto, setRunningAuto] = useState(false);
  const [typeFilter, setTypeFilter] = useState('All');
  const [segmentFilter, setSegmentFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [actionNotice, setActionNotice] = useState('');
  const [impactModalData, setImpactModalData] = useState(null);

  // Decision Audit History Drawer/Modal
  const [showAuditHistory, setShowAuditHistory] = useState(false);
  const [auditLogs, setAuditLogs] = useState([]);
  const [auditLoading, setAuditLoading] = useState(false);
  const [auditModeFilter, setAuditModeFilter] = useState('All');

  const loadRecommendations = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('retainly_token');
      const params = new URLSearchParams();
      if (typeFilter !== 'All') params.append('type', typeFilter);
      if (segmentFilter !== 'All') params.append('segment', segmentFilter);

      const res = await fetch(`/api/recommendations?${params.toString()}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      setRecommendations(data.recommendations || []);
      if (data.kpis) setKpis(data.kpis);
      if (data.autoSettings) setAutoSettings(data.autoSettings);
      if (data.auditSummary) setAuditSummary(data.auditSummary);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const loadAuditLogs = async (mode = auditModeFilter) => {
    setAuditLoading(true);
    try {
      const token = localStorage.getItem('retainly_token');
      const params = new URLSearchParams();
      if (mode && mode !== 'All') params.append('mode', mode);
      const res = await fetch(`/api/recommendations/audit-logs?${params.toString()}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      setAuditLogs(data.logs || []);
    } catch (err) {
      console.error(err);
    } finally {
      setAuditLoading(false);
    }
  };

  useEffect(() => {
    loadRecommendations();
  }, [typeFilter, segmentFilter]);

  useEffect(() => {
    if (showAuditHistory) {
      loadAuditLogs(auditModeFilter);
    }
  }, [showAuditHistory, auditModeFilter]);

  const handleGenerateRecommendations = async () => {
    setGenerating(true);
    setActionNotice('');
    try {
      const token = localStorage.getItem('retainly_token');
      const res = await fetch('/api/recommendations/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({})
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to generate recommendations');

      setActionNotice(data.message || `Successfully generated ${data.count} pricing recommendations!`);
      setTimeout(() => setActionNotice(''), 6000);
      loadRecommendations();
      if (showAuditHistory) loadAuditLogs();
    } catch (err) {
      alert(err.message);
    } finally {
      setGenerating(false);
    }
  };

  const handleRunAutoApplyNow = async () => {
    setRunningAuto(true);
    setActionNotice('');
    try {
      const token = localStorage.getItem('retainly_token');
      const res = await fetch('/api/recommendations/auto-apply-now', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to run Auto-Apply');

      setActionNotice(data.message);
      setTimeout(() => setActionNotice(''), 6500);
      loadRecommendations();
      if (showAuditHistory) loadAuditLogs();
    } catch (err) {
      alert(err.message);
    } finally {
      setRunningAuto(false);
    }
  };

  const handleApproveApply = async (id, name, price) => {
    try {
      const token = localStorage.getItem('retainly_token');
      const res = await fetch(`/api/recommendations/${id}/apply`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      setActionNotice(data.message || `Promotional rate of $${price} activated for ${name}!`);
      setTimeout(() => setActionNotice(''), 4500);
      loadRecommendations();
      if (showAuditHistory) loadAuditLogs();
    } catch (err) {
      console.error(err);
    }
  };

  const filteredRecs = recommendations.filter((r) => {
    if (!search) return true;
    const term = search.toLowerCase();
    return (
      r.customer_name?.toLowerCase().includes(term) ||
      r.customer_id?.toLowerCase().includes(term) ||
      r.email?.toLowerCase().includes(term) ||
      r.recommendation_type?.toLowerCase().includes(term)
    );
  });

  const typeBadge = (type) => {
    const t = String(type || 'Promo');
    if (t.includes('Loyalty')) {
      return <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-100 text-blue-800 border border-blue-200">{t}</span>;
    }
    if (t.includes('Welcome')) {
      return <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-purple-100 text-purple-800 border border-purple-200">{t}</span>;
    }
    if (t.includes('Retention')) {
      return <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-800 border border-rose-200">{t}</span>;
    }
    if (t.includes('Win-Back')) {
      return <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-200">{t}</span>;
    }
    return <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">{t}</span>;
  };

  const modeBadge = (mode) => {
    if (mode === 'Auto-Applied') {
      return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">{mode}</span>;
    }
    if (mode === 'Manually Applied') {
      return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800 border border-blue-200">{mode}</span>;
    }
    return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">{mode}</span>;
  };

  return (
    <div className="space-y-6">
      
      {/* Top Action Header */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Tag className="w-5 h-5 text-blue-600" />
            <span>Personalized Pricing Recommendations</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Tailored retention and upgrade offers generated from customer segment and engagement data
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <button
            onClick={() => setShowAuditHistory(true)}
            className="px-3.5 py-2 rounded-xl border border-slate-200 hover:border-blue-300 bg-slate-50 hover:bg-blue-50/60 text-slate-700 text-xs font-bold transition flex items-center space-x-1.5"
          >
            <History className="w-3.5 h-3.5 text-blue-600" />
            <span>Decision Audit History ({auditSummary.totalLogs})</span>
          </button>

          <button
            onClick={handleGenerateRecommendations}
            disabled={generating}
            className="px-4 py-2 rounded-xl text-white text-xs font-bold shadow-md hover:brightness-110 active:scale-95 transition flex items-center space-x-1.5 disabled:opacity-60"
            style={{ backgroundColor: '#2541B2' }}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${generating ? 'animate-spin' : ''}`} />
            <span>{generating ? 'Generating...' : 'Generate Recommendations'}</span>
          </button>
        </div>
      </div>

      {/* Auto-Apply Guardrail Status Bar */}
      <div className={`p-4 rounded-2xl border shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3 ${
        autoSettings.autoApplyEnabled
          ? 'bg-emerald-50/70 border-emerald-200'
          : 'bg-white border-slate-200'
      }`}>
        <div className="flex items-start sm:items-center space-x-3">
          <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${
            autoSettings.autoApplyEnabled ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-600'
          }`}>
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div className="text-xs">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-bold text-slate-900">
                Auto-Apply Guardrail: {autoSettings.autoApplyEnabled ? 'Enabled' : 'Manual Approval Mode'}
              </span>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                autoSettings.autoApplyEnabled
                  ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                  : 'bg-slate-100 text-slate-600 border-slate-200'
              }`}>
                Discount Cap: ≤ {autoSettings.autoApplyMaxDiscount}%
              </span>
            </div>
            <p className="text-[11px] text-slate-600 mt-0.5">
              {autoSettings.autoApplyEnabled
                ? `Offers ≤ ${autoSettings.autoApplyMaxDiscount}% apply automatically with Decision Audit Logs${autoSettings.autoGenerateAuditReport ? ' & timestamped Reports' : ''}. Higher discounts wait for manual approval.`
                : `Manual review required for all recommendations. You can enable Auto-Apply under a discount cap in Settings or run a guarded batch now.`}
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2 flex-shrink-0">
          {onNavigateTo && (
            <>
              <button
                onClick={() => onNavigateTo('reports')}
                className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-[11px] font-semibold transition flex items-center space-x-1"
              >
                <FileText className="w-3.5 h-3.5 text-blue-600" />
                <span>Audit Reports</span>
              </button>
              <button
                onClick={() => onNavigateTo('settings')}
                className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-[11px] font-semibold transition flex items-center space-x-1"
              >
                <SettingsIcon className="w-3.5 h-3.5 text-slate-500" />
                <span>Configure Cap</span>
              </button>
            </>
          )}
          <button
            onClick={handleRunAutoApplyNow}
            disabled={runningAuto}
            className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold shadow-sm transition flex items-center space-x-1.5 disabled:opacity-50"
          >
            <Zap className="w-3.5 h-3.5" />
            <span>{runningAuto ? 'Running...' : `Run Auto-Apply (≤ ${autoSettings.autoApplyMaxDiscount}%)`}</span>
          </button>
        </div>
      </div>

      {/* Global Success / Alert Banner */}
      {actionNotice && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium flex items-center space-x-2 animate-in fade-in">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
          <span>{actionNotice}</span>
        </div>
      )}

      {/* Summary KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Active Recommendations</span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <Tag className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-black text-slate-900">{kpis.totalRecommendations}</div>
            <div className="text-xs text-slate-500 mt-1">Tailored subscriber pricing offers</div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Projected Revenue Protected</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-black text-emerald-600">${kpis.projectedMonthlyRevenueSaved?.toLocaleString() || '0.00'}</div>
            <div className="text-xs text-emerald-700 font-medium mt-1">Monthly retained revenue value</div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Customers Targeted</span>
            <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-black text-slate-900">{kpis.customersTargeted} accounts</div>
            <div className="text-xs text-slate-500 mt-1">Across active customer segments</div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Est. Churn Reduction</span>
            <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-black text-purple-600">+{kpis.estimatedChurnReduction}%</div>
            <div className="text-xs text-purple-700 font-medium mt-1">Expected retention improvement</div>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by customer name, email, or offer..."
              className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-10 pr-4 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:bg-white transition"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center space-x-1.5 text-xs text-slate-600">
              <span className="font-medium text-slate-500">Offer Type:</span>
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:outline-none focus:border-blue-500"
              >
                <option value="All">All Types</option>
                <option value="Loyalty Reward">Loyalty Reward</option>
                <option value="Welcome Offer">Welcome Offer</option>
                <option value="Retention Incentive">Retention Incentive</option>
                <option value="Win-Back Campaign">Win-Back Campaign</option>
              </select>
            </div>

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

            <button
              onClick={loadRecommendations}
              className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-500 transition"
              title="Refresh Recommendations"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Recommendations Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 uppercase text-[11px] font-semibold border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Customer Name</th>
                <th className="py-3 px-4">Segment</th>
                <th className="py-3 px-4">Current Plan &amp; Price</th>
                <th className="py-3 px-4">Recommendation Type</th>
                <th className="py-3 px-4">Discount</th>
                <th className="py-3 px-4">Recommended Price</th>
                <th className="py-3 px-4">Rationale</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan="8" className="py-12 text-center text-slate-400">
                    <div className="inline-block w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mb-2" />
                    <div>Loading pricing recommendations...</div>
                  </td>
                </tr>
              ) : filteredRecs.length === 0 ? (
                <tr>
                  <td colSpan="8" className="py-12 text-center text-slate-500">
                    No recommendations match the filter criteria.
                  </td>
                </tr>
              ) : (
                filteredRecs.map((r) => {
                  const isApplied = r.status === 'Applied';
                  const discPct = r.discount_rate != null ? (r.discount_rate > 1 ? r.discount_rate : (r.discount_rate * 100)) : 15;
                  const exceedsCap = !isApplied && discPct > autoSettings.autoApplyMaxDiscount;

                  return (
                    <tr key={r.recommendation_id} className="hover:bg-slate-50/70 transition">
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900">{r.customer_name}</div>
                        <div className="text-slate-400 text-[10px]">{r.email}</div>
                      </td>

                      <td className="py-3 px-4">
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold border bg-slate-100 text-slate-800">
                          {r.segment_name || 'Active'}
                        </span>
                      </td>

                      <td className="py-3 px-4">
                        <span className="font-semibold text-slate-800">{r.plan_name || 'Standard'}</span>
                        <span className="text-slate-400 block text-[10px]">${(r.original_price != null ? r.original_price : 59.80).toFixed(2)} / mo</span>
                      </td>

                      <td className="py-3 px-4">
                        {typeBadge(r.recommendation_type)}
                      </td>

                      <td className="py-3 px-4">
                        <span className="font-bold text-blue-600">{discPct.toFixed(0)}%</span>
                        {exceedsCap && autoSettings.autoApplyEnabled && (
                          <span className="block text-[9px] font-semibold text-amber-600 flex items-center gap-0.5 mt-0.5">
                            <AlertTriangle className="w-2.5 h-2.5" /> Exceeds {autoSettings.autoApplyMaxDiscount}% cap
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4">
                        <span className="font-black text-emerald-600 text-sm">
                          ${(r.recommended_price != null ? r.recommended_price : ((r.original_price || 59.80) * 0.85)).toFixed(2)}
                        </span>
                        <span className="text-[10px] text-slate-400 block">/ month</span>
                      </td>

                      <td className="py-3 px-4 max-w-xs text-slate-600 text-[11px] leading-tight" title={r.rationale}>
                        {r.rationale || 'Personalized pricing recommendation based on subscriber behavior.'}
                      </td>

                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end space-x-2">
                          <button
                            onClick={() => setImpactModalData(r)}
                            className="px-2.5 py-1 rounded-md border border-slate-300 hover:border-blue-400 hover:bg-blue-50/50 text-slate-700 text-[11px] font-semibold transition"
                          >
                            View Impact
                          </button>

                          <button
                            onClick={() => handleApproveApply(r.recommendation_id, r.customer_name, r.recommended_price)}
                            disabled={isApplied}
                            className={`px-3 py-1 rounded-md text-[11px] font-bold shadow-sm transition flex items-center space-x-1 ${
                              isApplied
                                ? 'bg-emerald-100 text-emerald-800 border border-emerald-300 cursor-default'
                                : 'bg-[#2541B2] hover:bg-blue-700 text-white'
                            }`}
                          >
                            {isApplied ? (
                              <>
                                <Check className="w-3 h-3 text-emerald-600" />
                                <span>Applied</span>
                              </>
                            ) : (
                              <span>Approve &amp; Apply</span>
                            )}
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

        <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <span>Showing <strong>{filteredRecs.length}</strong> pricing recommendations</span>
        </div>
      </div>

      {/* Decision Audit History Modal */}
      {showAuditHistory && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-5xl w-full max-h-[88vh] flex flex-col border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95">
            <div className="p-5 bg-[#0D1230] text-white flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold flex items-center gap-2">
                  <History className="w-5 h-5 text-blue-400" />
                  <span>Decision Audit History</span>
                </h3>
                <p className="text-xs text-slate-300 mt-0.5">
                  Complete ledger of Auto-Applied, Manually Approved, and Cap-Held pricing decisions (GMT+8 Kuala Lumpur)
                </p>
              </div>
              <button
                onClick={() => setShowAuditHistory(false)}
                className="text-slate-400 hover:text-white p-1.5 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center space-x-3">
                <span className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-800 font-bold">
                  Auto-Applied: {auditSummary.autoApplied}
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-blue-100 text-blue-800 font-bold">
                  Manually Applied: {auditSummary.manuallyApplied}
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-amber-100 text-amber-800 font-bold">
                  Skipped (&gt;Cap): {auditSummary.skippedCap}
                </span>
              </div>

              <div className="flex items-center space-x-2">
                <span className="text-slate-500 font-medium">Filter:</span>
                <select
                  value={auditModeFilter}
                  onChange={(e) => setAuditModeFilter(e.target.value)}
                  className="bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700"
                >
                  <option value="All">All Decisions</option>
                  <option value="Auto-Applied">Auto-Applied</option>
                  <option value="Manually Applied">Manually Applied</option>
                  <option value="Skipped (Exceeds Cap)">Skipped (Exceeds Cap)</option>
                </select>
              </div>
            </div>

            <div className="flex-1 overflow-auto p-4">
              {auditLoading ? (
                <div className="py-12 text-center text-xs text-slate-400">Loading decision audit history...</div>
              ) : auditLogs.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-500">
                  No decision audit events recorded yet. Enable Auto-Apply in Settings, click &quot;Run Auto-Apply&quot;, or manually approve an offer to record history.
                </div>
              ) : (
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600 uppercase text-[10px] font-bold border-b border-slate-200">
                    <tr>
                      <th className="py-2.5 px-3">Decided At (GMT+8)</th>
                      <th className="py-2.5 px-3">Customer</th>
                      <th className="py-2.5 px-3">Offer Type</th>
                      <th className="py-2.5 px-3">Discount / Cap</th>
                      <th className="py-2.5 px-3">Price</th>
                      <th className="py-2.5 px-3">Decision Mode</th>
                      <th className="py-2.5 px-3">Trigger Source</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {auditLogs.map((log) => {
                      const pct = Number(log.discount_rate) > 1 ? Number(log.discount_rate) : Number(log.discount_rate) * 100;
                      return (
                        <tr key={log.audit_id} className="hover:bg-slate-50">
                          <td className="py-2.5 px-3 font-mono text-[11px] text-slate-600 whitespace-nowrap">{log.decided_at}</td>
                          <td className="py-2.5 px-3">
                            <span className="font-bold text-slate-900 block">{log.customer_name || log.customer_id}</span>
                            <span className="text-[10px] text-slate-400">{log.segment_name} • {log.plan_name}</span>
                          </td>
                          <td className="py-2.5 px-3">{typeBadge(log.recommendation_type)}</td>
                          <td className="py-2.5 px-3">
                            <strong className="text-slate-900">{Math.round(pct)}%</strong>
                            {log.discount_cap != null && (
                              <span className="text-[10px] text-slate-400 block">Cap: {log.discount_cap}%</span>
                            )}
                          </td>
                          <td className="py-2.5 px-3 whitespace-nowrap">
                            <span className="text-slate-400 line-through mr-1">${Number(log.original_price).toFixed(2)}</span>
                            <strong className="text-emerald-700">${Number(log.applied_price).toFixed(2)}</strong>
                          </td>
                          <td className="py-2.5 px-3 whitespace-nowrap">{modeBadge(log.execution_mode)}</td>
                          <td className="py-2.5 px-3 text-[11px] text-slate-600">{log.trigger_source}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs">
              <span className="text-slate-500">
                Showing {auditLogs.length} audit entries
              </span>
              <div className="flex items-center space-x-2">
                {onNavigateTo && (
                  <button
                    onClick={() => {
                      setShowAuditHistory(false);
                      onNavigateTo('reports');
                    }}
                    className="px-4 py-2 rounded-lg text-white font-semibold text-xs"
                    style={{ backgroundColor: '#2541B2' }}
                  >
                    View Generated Audit Reports
                  </button>
                )}
                <button
                  onClick={() => setShowAuditHistory(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 font-semibold text-xs"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Single Recommendation Impact Preview Modal */}
      {impactModalData && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full border border-slate-200 p-6 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">Offer Impact: {impactModalData.customer_name}</h3>
              <button 
                onClick={() => setImpactModalData(null)}
                className="text-slate-400 hover:text-slate-700 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 bg-slate-50 rounded-xl">
                  <span className="text-slate-400 block text-[10px] uppercase font-semibold">Current Rate</span>
                  <strong className="text-base text-slate-900 line-through">${impactModalData.original_price?.toFixed(2)}/mo</strong>
                </div>
                <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-100">
                  <span className="text-emerald-700 block text-[10px] uppercase font-semibold">Recommended Rate</span>
                  <strong className="text-base text-emerald-700">${impactModalData.recommended_price?.toFixed(2)}/mo</strong>
                </div>
              </div>

              <div className="p-3 bg-blue-50/70 rounded-xl border border-blue-100 text-slate-700 space-y-1">
                <strong className="text-blue-900 block">Recommendation Note:</strong>
                <p>{impactModalData.rationale || 'Personalized incentive designed to support retention.'}</p>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-500">Estimated Retention Probability:</span>
                  <strong className="text-blue-600 font-bold">{impactModalData.estimated_retention_rate || 91}%</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Estimated 1-Year Projected Revenue:</span>
                  <strong className="text-slate-800 font-bold">${impactModalData.estimated_revenue ? impactModalData.estimated_revenue.toFixed(2) : ((impactModalData.recommended_price || 49.9) * 12).toFixed(2)}</strong>
                </div>
              </div>
            </div>

            <div className="mt-6 pt-3 border-t border-slate-100 flex justify-end space-x-2">
              <button
                type="button"
                onClick={() => setImpactModalData(null)}
                className="px-4 py-2 border border-slate-200 rounded-lg text-xs font-semibold text-slate-600"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  handleApproveApply(impactModalData.recommendation_id, impactModalData.customer_name, impactModalData.recommended_price);
                  setImpactModalData(null);
                }}
                className="px-4 py-2 rounded-lg text-white text-xs font-bold shadow-sm"
                style={{ backgroundColor: '#2541B2' }}
              >
                Approve &amp; Apply
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
