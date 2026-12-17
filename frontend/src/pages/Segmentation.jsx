import React, { useState, useEffect } from 'react';
import { 
  Sparkles, 
  Users, 
  AlertTriangle, 
  Sliders, 
  X,
  Check,
  UserCheck,
  UserX
} from 'lucide-react';

export default function Segmentation() {
  // Tabs: 'recalculate' vs 'roster'
  const [activeTab, setActiveTab] = useState('recalculate');

  // ==========================================
  // SECTION 1: SEGMENTATION METHOD
  // ==========================================
  const [method, setMethod] = useState('rule_based');

  // ==========================================
  // SECTION 2: EDITABLE SEGMENTATION RULES (TENURE & ENGAGEMENT SCORE ONLY)
  // ==========================================
  const [rules, setRules] = useState({
    loyal: {
      minTenure: 12,
      minScore: 70
    },
    active: {
      minTenure: 3,
      maxTenure: 12,
      minScore: 40,
      maxScore: 69
    },
    atRisk: {
      minTenure: 0,
      maxScore: 40
    },
    inactive: {
      minTenure: 0,
      maxScore: 0
    }
  });

  // Modal to edit segment rule
  const [editingRuleSegment, setEditingRuleSegment] = useState(null);
  const [tempRuleValues, setTempRuleValues] = useState({});

  // ==========================================
  // SECTION 3: CALCULATION SETTINGS
  // ==========================================
  const [dateRange, setDateRange] = useState('All Time');

  // Execution & Live Results State
  const [calculating, setCalculating] = useState(false);
  const [toastResult, setToastResult] = useState(null);
  const [segmentsSummary, setSegmentsSummary] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [selectedRosterSegment, setSelectedRosterSegment] = useState('All');

  // Load existing segments & customers
  const loadOverview = async () => {
    try {
      const token = localStorage.getItem('retainly_token');
      const [segRes, custRes] = await Promise.all([
        fetch('/api/segments', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('/api/customers', { headers: { 'Authorization': `Bearer ${token}` } })
      ]);
      const segData = await segRes.json();
      const custData = await custRes.json();
      setSegmentsSummary(segData.segmentSummary || []);
      setCustomers(custData.customers || []);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadOverview();
  }, []);

  // Open Edit Rule Modal
  const handleOpenEditRule = (segKey) => {
    setEditingRuleSegment(segKey);
    setTempRuleValues({ ...rules[segKey] });
  };

  const handleSaveRule = () => {
    if (editingRuleSegment) {
      setRules({
        ...rules,
        [editingRuleSegment]: { ...tempRuleValues }
      });
      setEditingRuleSegment(null);
    }
  };

  // Reset to default settings
  const handleResetDefaults = () => {
    setMethod('rule_based');
    setDateRange('All Time');
    setRules({
      loyal: { minTenure: 12, minScore: 70 },
      active: { minTenure: 3, maxTenure: 12, minScore: 40, maxScore: 69 },
      atRisk: { minTenure: 0, maxScore: 40 },
      inactive: { minTenure: 0, maxScore: 0 }
    });
  };

  // Execute Recalculate Segments
  const handleRecalculate = async () => {
    setCalculating(true);
    setToastResult(null);

    try {
      const token = localStorage.getItem('retainly_token');
      const res = await fetch('/api/segmentation/recalculate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          method,
          dateRange,
          rules
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to recalculate segments');

      setToastResult(data);
      loadOverview();
    } catch (err) {
      alert(err.message);
    } finally {
      setCalculating(false);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Top Navigation Tabs */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center space-x-2">
          <button
            onClick={() => setActiveTab('recalculate')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center space-x-2 ${
              activeTab === 'recalculate'
                ? 'bg-[#2541B2] text-white shadow-md'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Sliders className="w-4 h-4" />
            <span>Recalculate Segments</span>
          </button>

          <button
            onClick={() => setActiveTab('roster')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center space-x-2 ${
              activeTab === 'roster'
                ? 'bg-[#2541B2] text-white shadow-md'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Segment Cohort Distribution ({customers.length})</span>
          </button>
        </div>
      </div>

      {/* Recalculation Results Summary Toast */}
      {toastResult && (
        <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-950 shadow-sm animate-in fade-in space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2.5">
              <div className="w-8 h-8 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold">
                <Check className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-emerald-900">{toastResult.message}</h4>
                <p className="text-xs text-emerald-700">
                  Processed {toastResult.totalProcessed} accounts using {toastResult.methodUsed}.
                </p>
              </div>
            </div>
            <button 
              onClick={() => setToastResult(null)}
              className="text-emerald-700 hover:text-emerald-900 p-1"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-emerald-200/60 text-xs">
            <div className="bg-white/80 p-3 rounded-xl border border-emerald-100">
              <span className="text-emerald-700 block text-[11px] font-semibold uppercase">Loyal Segment</span>
              <strong className="text-base text-slate-900">{toastResult.distribution.Loyal || 0} users</strong>
              <span className="text-[10px] text-emerald-600 block mt-0.5">
                +{toastResult.movedCounts?.Loyal || 0} moved into Loyal
              </span>
            </div>

            <div className="bg-white/80 p-3 rounded-xl border border-emerald-100">
              <span className="text-emerald-700 block text-[11px] font-semibold uppercase">Active Segment</span>
              <strong className="text-base text-slate-900">{toastResult.distribution.Active || 0} users</strong>
              <span className="text-[10px] text-blue-600 block mt-0.5">
                +{toastResult.movedCounts?.Active || 0} moved into Active
              </span>
            </div>

            <div className="bg-white/80 p-3 rounded-xl border border-emerald-100">
              <span className="text-emerald-700 block text-[11px] font-semibold uppercase">At Risk Segment</span>
              <strong className="text-base text-slate-900">{toastResult.distribution['At Risk'] || 0} users</strong>
              <span className="text-[10px] text-amber-600 block mt-0.5">
                {toastResult.movedCounts?.['At Risk'] || 0} moved into At Risk
              </span>
            </div>

            <div className="bg-white/80 p-3 rounded-xl border border-emerald-100">
              <span className="text-emerald-700 block text-[11px] font-semibold uppercase">Inactive Segment</span>
              <strong className="text-base text-slate-900">{toastResult.distribution.Inactive || 0} users</strong>
              <span className="text-[10px] text-rose-600 block mt-0.5">
                {toastResult.movedCounts?.Inactive || 0} moved into Inactive
              </span>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 1: RECALCULATE SEGMENTS WORKFLOW                     */}
      {/* ======================================================== */}
      {activeTab === 'recalculate' && (
        <div className="space-y-6">
          
          {/* ---------------------------------------------------- */}
          {/* SECTION 1: SELECT SEGMENTATION METHOD                */}
          {/* ---------------------------------------------------- */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-xs font-bold">1</span>
                <span>Select Segmentation Method</span>
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Choose between business rules or automated clustering
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Radio Card 1: Rule Based */}
              <div 
                onClick={() => setMethod('rule_based')}
                className={`p-5 rounded-2xl border cursor-pointer transition-all flex items-start space-x-3.5 ${
                  method === 'rule_based'
                    ? 'bg-blue-50/50 border-blue-500 ring-2 ring-blue-500/20 shadow-sm'
                    : 'bg-slate-50/60 border-slate-200 hover:border-slate-300'
                }`}
              >
                <input
                  type="radio"
                  name="segmentationMethod"
                  checked={method === 'rule_based'}
                  onChange={() => setMethod('rule_based')}
                  className="mt-1 w-4 h-4 text-blue-600 focus:ring-blue-500 cursor-pointer"
                />
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-slate-900">Rule Based (Current)</span>
                    <span className="text-[10px] font-bold text-blue-700 bg-blue-100 px-2 py-0.5 rounded-full">
                      Standard Logic
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                    Segment customers using business rules based on tenure and engagement score.
                  </p>
                </div>
              </div>

              {/* Radio Card 2: AI Driven */}
              <div 
                onClick={() => setMethod('ai_driven')}
                className={`p-5 rounded-2xl border cursor-pointer transition-all flex items-start space-x-3.5 ${
                  method === 'ai_driven'
                    ? 'bg-purple-50/50 border-purple-500 ring-2 ring-purple-500/20 shadow-sm'
                    : 'bg-slate-50/60 border-slate-200 hover:border-slate-300'
                }`}
              >
                <input
                  type="radio"
                  name="segmentationMethod"
                  checked={method === 'ai_driven'}
                  onChange={() => setMethod('ai_driven')}
                  className="mt-1 w-4 h-4 text-purple-600 focus:ring-purple-500 cursor-pointer"
                />
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-slate-900">AI Driven (Advanced)</span>
                    <span className="text-[10px] font-bold text-purple-700 bg-purple-100 px-2 py-0.5 rounded-full">
                      Clustering
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                    Automatically group customer segments based on tenure, engagement score, and spend.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* ---------------------------------------------------- */}
          {/* SECTION 2: REVIEW SEGMENTATION RULES                 */}
          {/* ---------------------------------------------------- */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-xs font-bold">2</span>
                  <span>Review Segmentation Rules</span>
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Tenure and engagement score criteria used to classify customers
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              
              {/* 1. Loyal Segment */}
              <div className="bg-slate-50/70 p-4 rounded-2xl border border-slate-200/90 flex flex-col justify-between hover:shadow-sm transition">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center space-x-2">
                      <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center">
                        <UserCheck className="w-4 h-4" />
                      </div>
                      <span className="font-bold text-sm text-slate-900">Loyal</span>
                    </div>
                    <button
                      onClick={() => handleOpenEditRule('loyal')}
                      className="px-2.5 py-1 text-[11px] font-semibold text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded-md transition"
                    >
                      Edit
                    </button>
                  </div>

                  <div className="text-[11px] text-slate-500 font-semibold uppercase mb-1.5">
                    Key Criteria
                  </div>
                  <ul className="text-xs text-slate-700 space-y-1.5">
                    <li className="flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                      <span>Tenure &gt;= <strong>{rules.loyal.minTenure} months</strong></span>
                    </li>
                    <li className="flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                      <span>Engagement Score &gt;= <strong>{rules.loyal.minScore}</strong></span>
                    </li>
                  </ul>
                </div>
              </div>

              {/* 2. Active Segment */}
              <div className="bg-slate-50/70 p-4 rounded-2xl border border-slate-200/90 flex flex-col justify-between hover:shadow-sm transition">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center space-x-2">
                      <div className="w-8 h-8 rounded-full bg-purple-100 text-purple-600 flex items-center justify-center">
                        <Users className="w-4 h-4" />
                      </div>
                      <span className="font-bold text-sm text-slate-900">Active</span>
                    </div>
                    <button
                      onClick={() => handleOpenEditRule('active')}
                      className="px-2.5 py-1 text-[11px] font-semibold text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded-md transition"
                    >
                      Edit
                    </button>
                  </div>

                  <div className="text-[11px] text-slate-500 font-semibold uppercase mb-1.5">
                    Key Criteria
                  </div>
                  <ul className="text-xs text-slate-700 space-y-1.5">
                    <li className="flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-purple-500" />
                      <span>Tenure <strong>{rules.active.minTenure} - {rules.active.maxTenure} months</strong></span>
                    </li>
                    <li className="flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-purple-500" />
                      <span>Engagement Score <strong>{rules.active.minScore} - {rules.active.maxScore}</strong></span>
                    </li>
                  </ul>
                </div>
              </div>

              {/* 3. At Risk Segment */}
              <div className="bg-slate-50/70 p-4 rounded-2xl border border-slate-200/90 flex flex-col justify-between hover:shadow-sm transition">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center space-x-2">
                      <div className="w-8 h-8 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center">
                        <AlertTriangle className="w-4 h-4" />
                      </div>
                      <span className="font-bold text-sm text-slate-900">At Risk</span>
                    </div>
                    <button
                      onClick={() => handleOpenEditRule('atRisk')}
                      className="px-2.5 py-1 text-[11px] font-semibold text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded-md transition"
                    >
                      Edit
                    </button>
                  </div>

                  <div className="text-[11px] text-slate-500 font-semibold uppercase mb-1.5">
                    Key Criteria
                  </div>
                  <ul className="text-xs text-slate-700 space-y-1.5">
                    <li className="flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                      <span>Tenure &gt;= <strong>{rules.atRisk.minTenure} months</strong></span>
                    </li>
                    <li className="flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                      <span>Engagement Score &lt; <strong>{rules.atRisk.maxScore}</strong></span>
                    </li>
                  </ul>
                </div>
              </div>

              {/* 4. Inactive Segment */}
              <div className="bg-slate-50/70 p-4 rounded-2xl border border-slate-200/90 flex flex-col justify-between hover:shadow-sm transition">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center space-x-2">
                      <div className="w-8 h-8 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center">
                        <UserX className="w-4 h-4" />
                      </div>
                      <span className="font-bold text-sm text-slate-900">Inactive</span>
                    </div>
                    <button
                      onClick={() => handleOpenEditRule('inactive')}
                      className="px-2.5 py-1 text-[11px] font-semibold text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded-md transition"
                    >
                      Edit
                    </button>
                  </div>

                  <div className="text-[11px] text-slate-500 font-semibold uppercase mb-1.5">
                    Key Criteria
                  </div>
                  <ul className="text-xs text-slate-700 space-y-1.5">
                    <li className="flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                      <span>Tenure &gt;= <strong>{rules.inactive.minTenure} months</strong></span>
                    </li>
                    <li className="flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                      <span>Engagement Score &lt;= <strong>{rules.inactive.maxScore}</strong></span>
                    </li>
                  </ul>
                </div>
              </div>

            </div>
          </div>

          {/* ---------------------------------------------------- */}
          {/* SECTION 3: SELECT DATA & CALCULATION SETTINGS        */}
          {/* ---------------------------------------------------- */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-5">
            <div>
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-xs font-bold">3</span>
                <span>Select Data & Calculation Settings</span>
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Configure time horizon for customer segmentation recalculation
              </p>
            </div>

            <div className="max-w-sm">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Date Range
              </label>
              <select
                value={dateRange}
                onChange={(e) => setDateRange(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:border-blue-500"
              >
                <option value="Last 30 Days">Last 30 Days</option>
                <option value="Last 90 Days">Last 90 Days</option>
                <option value="All Time">All Time</option>
              </select>
            </div>

            {/* Bottom Actions: Cancel & Recalculate Segment */}
            <div className="pt-6 border-t border-slate-100 flex items-center justify-end space-x-3">
              <button
                type="button"
                onClick={handleResetDefaults}
                className="px-5 py-2.5 rounded-lg border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleRecalculate}
                disabled={calculating}
                className="px-6 py-2.5 rounded-lg text-white text-xs font-semibold shadow-md hover:brightness-110 active:scale-95 transition flex items-center space-x-2 disabled:opacity-60"
                style={{ backgroundColor: '#2541B2' }}
              >
                {calculating ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>Recalculate Segment</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 2: SEGMENT COHORT DISTRIBUTION & ROSTER              */}
      {/* ======================================================== */}
      {activeTab === 'roster' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {segmentsSummary.map((seg) => (
              <div 
                key={seg.segment_name}
                onClick={() => setSelectedRosterSegment(selectedRosterSegment === seg.segment_name ? 'All' : seg.segment_name)}
                className={`bg-white p-5 rounded-2xl border cursor-pointer transition hover:shadow-md ${
                  selectedRosterSegment === seg.segment_name
                    ? 'border-blue-500 ring-2 ring-blue-500/20'
                    : 'border-slate-200'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm text-slate-800">{seg.segment_name}</span>
                  <span className="text-xl font-black text-slate-900">{seg.total_customers}</span>
                </div>
                <div className="mt-3 text-xs space-y-1 text-slate-600">
                  <div className="flex justify-between">
                    <span>Avg Score:</span>
                    <strong className="text-slate-900">{seg.avg_engagement_score ? seg.avg_engagement_score.toFixed(1) : '-'}%</strong>
                  </div>
                  <div className="flex justify-between">
                    <span>Avg Tenure:</span>
                    <strong className="text-slate-900">{seg.avg_tenure_months ? seg.avg_tenure_months.toFixed(1) : '-'} mo</strong>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">
                {selectedRosterSegment === 'All' ? 'All Segmented Customers' : `${selectedRosterSegment} Segment Customers`}
              </h3>
              {selectedRosterSegment !== 'All' && (
                <button
                  onClick={() => setSelectedRosterSegment('All')}
                  className="text-xs text-blue-600 hover:underline font-semibold"
                >
                  Show All Segments
                </button>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 uppercase text-[11px] font-semibold border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-3">Customer</th>
                    <th className="py-2.5 px-3">Plan</th>
                    <th className="py-2.5 px-3">Tenure</th>
                    <th className="py-2.5 px-3">Score</th>
                    <th className="py-2.5 px-3">Reason</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {customers
                    .filter(c => selectedRosterSegment === 'All' || c.segment_name === selectedRosterSegment)
                    .map((c) => (
                      <tr key={c.customer_id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-3">
                          <span className="font-bold text-slate-900 block">{c.customer_name}</span>
                          <span className="text-slate-400 text-[10px]">{c.email}</span>
                        </td>
                        <td className="py-3 px-3">
                          <span className="font-medium text-slate-800">{c.plan_name}</span>
                          <span className="text-slate-400 block text-[10px]">${c.monthly_price}/mo</span>
                        </td>
                        <td className="py-3 px-3 font-medium text-slate-700">
                          {c.subscription_tenure} mo
                        </td>
                        <td className="py-3 px-3">
                          <span className="font-bold text-emerald-600">{c.engagement_score}%</span>
                        </td>
                        <td className="py-3 px-3 text-slate-600 max-w-sm truncate" title={c.segment_reason}>
                          {c.segment_reason}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL: EDIT SEGMENTATION RULE (TENURE & ENGAGEMENT SCORE)*/}
      {/* ======================================================== */}
      {editingRuleSegment && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full border border-slate-200 p-6 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900 capitalize">
                Edit {editingRuleSegment === 'atRisk' ? 'At Risk' : editingRuleSegment} Rule
              </h3>
              <button 
                onClick={() => setEditingRuleSegment(null)}
                className="text-slate-400 hover:text-slate-700 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4 text-xs">
              {tempRuleValues.minTenure !== undefined && (
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Minimum Tenure (Months)</label>
                  <input
                    type="number"
                    min="0"
                    max="60"
                    value={tempRuleValues.minTenure}
                    onChange={(e) => setTempRuleValues({ ...tempRuleValues, minTenure: parseInt(e.target.value) || 0 })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 font-medium"
                  />
                </div>
              )}

              {tempRuleValues.maxTenure !== undefined && (
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Maximum Tenure (Months)</label>
                  <input
                    type="number"
                    min="1"
                    max="60"
                    value={tempRuleValues.maxTenure}
                    onChange={(e) => setTempRuleValues({ ...tempRuleValues, maxTenure: parseInt(e.target.value) || 0 })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 font-medium"
                  />
                </div>
              )}

              {tempRuleValues.minScore !== undefined && (
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Minimum Engagement Score</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={tempRuleValues.minScore}
                    onChange={(e) => setTempRuleValues({ ...tempRuleValues, minScore: parseInt(e.target.value) || 0 })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 font-medium"
                  />
                </div>
              )}

              {tempRuleValues.maxScore !== undefined && (
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Maximum Engagement Score</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={tempRuleValues.maxScore}
                    onChange={(e) => setTempRuleValues({ ...tempRuleValues, maxScore: parseInt(e.target.value) || 0 })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 font-medium"
                  />
                </div>
              )}
            </div>

            <div className="mt-6 pt-3 border-t border-slate-100 flex justify-end space-x-2">
              <button
                type="button"
                onClick={() => setEditingRuleSegment(null)}
                className="px-4 py-2 border border-slate-200 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveRule}
                className="px-4 py-2 rounded-lg text-white text-xs font-semibold shadow-sm"
                style={{ backgroundColor: '#2541B2' }}
              >
                Save Rule
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
