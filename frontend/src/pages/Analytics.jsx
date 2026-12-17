import React, { useState, useEffect } from 'react';
import { 
  Sliders, 
  Sparkles, 
  Calculator
} from 'lucide-react';
import { 
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  LineChart, Line
} from 'recharts';

export default function Analytics() {
  const [selectedPlan, setSelectedPlan] = useState('All');
  const [selectedSegment, setSelectedSegment] = useState('All');
  const [discountPercent, setDiscountPercent] = useState(20);
  const [simulationResult, setSimulationResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const runSimulation = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('retainly_token');
      const res = await fetch('/api/analytics/simulate-price', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          planId: selectedPlan,
          targetSegment: selectedSegment,
          discountPercent
        })
      });
      const data = await res.json();
      setSimulationResult(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    runSimulation();
  }, [selectedPlan, selectedSegment, discountPercent]);

  const plans = simulationResult?.plans || [];
  const segments = simulationResult?.segments || ['Loyal', 'Active', 'At Risk', 'Inactive'];
  const sensitivityData = simulationResult?.sensitivityCurve || [];

  return (
    <div className="space-y-6">
      {/* Top Title Banner */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Calculator className="w-5 h-5 text-blue-600" />
            <span>Pricing Impact & Retention Analytics</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Explore how discount levels impact customer retention and monthly recurring revenue
          </p>
        </div>
      </div>

      {/* Controls & Real-Time Output */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Controls Panel */}
        <div className="lg:col-span-5 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-5">
          <div className="flex items-center space-x-2 pb-3 border-b border-slate-100">
            <Sliders className="w-4 h-4 text-blue-600" />
            <h3 className="text-sm font-bold text-slate-900">Scenario Parameters</h3>
          </div>

          {/* Plan Selector (Dynamic from DB) */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Subscription Plan
            </label>
            <select
              value={selectedPlan}
              onChange={(e) => setSelectedPlan(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:border-blue-500"
            >
              <option value="All">All Plans</option>
              {plans.map((p) => (
                <option key={p.plan_id} value={String(p.plan_id)}>
                  {p.plan_name} (${Number(p.monthly_price).toFixed(2)}/mo)
                </option>
              ))}
            </select>
          </div>

          {/* Segment Selector (Dynamic from DB) */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Customer Segment
            </label>
            <select
              value={selectedSegment}
              onChange={(e) => setSelectedSegment(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:border-blue-500"
            >
              <option value="All">All Customer Segments</option>
              {segments.map((seg) => (
                <option key={seg} value={seg}>{seg}</option>
              ))}
            </select>
          </div>

          {/* Discount Rate Slider */}
          <div>
            <div className="flex justify-between items-center mb-1.5">
              <label className="text-xs font-semibold text-slate-700">
                Discount Rate
              </label>
              <span className="text-sm font-black text-blue-600 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                {discountPercent}%
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="50"
              step="5"
              value={discountPercent}
              onChange={(e) => setDiscountPercent(parseInt(e.target.value))}
              className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
            />
            <div className="flex justify-between text-[10px] text-slate-400 mt-1">
              <span>0% (Full Price)</span>
              <span>25% (Moderate)</span>
              <span>50% (Max)</span>
            </div>
          </div>

          <div className="p-3 bg-blue-50/60 rounded-xl border border-blue-100 text-xs text-slate-600">
            <span className="font-semibold text-blue-900 block mb-0.5">Pricing Insight:</span>
            Adjusting the discount percentage estimates projected monthly revenue and retention lift for the selected subscriber group.
          </div>
        </div>

        {/* Live Outcomes */}
        <div className="lg:col-span-7 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100">
              <div className="flex items-center space-x-2">
                <Sparkles className="w-4 h-4 text-emerald-600" />
                <h3 className="text-sm font-bold text-slate-900">Projected Financial Outcomes</h3>
              </div>
              <span className="text-xs text-slate-500">
                Matching customers: <strong>{simulationResult?.targetCustomerCount || 0}</strong>
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-6">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                <span className="text-[11px] text-slate-500 block uppercase font-medium">Baseline MRR</span>
                <span className="text-base font-black text-slate-900">
                  ${simulationResult?.baselineMonthlyRevenue?.toFixed(2) || '0.00'}
                </span>
                <span className="text-[10px] text-slate-400 block">At 0% discount</span>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                <span className="text-[11px] text-slate-500 block uppercase font-medium">Projected MRR</span>
                <span className="text-base font-black text-slate-900">
                  ${simulationResult?.projectedMonthlyRevenue?.toFixed(2) || '0.00'}
                </span>
                <span className="text-[10px] text-slate-400 block">At {discountPercent}% discount</span>
              </div>

              <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-100">
                <span className="text-[11px] text-emerald-800 block uppercase font-semibold">Net Retained MRR</span>
                <span className="text-base font-black text-emerald-700">
                  ${simulationResult?.netRetainedMRR?.toFixed(2) || '0.00'}
                </span>
                <span className="text-[10px] text-emerald-600 block">Adjusted for retention</span>
              </div>
            </div>

            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
              <div className="flex justify-between text-xs">
                <span className="font-medium text-slate-600">Baseline Retention Rate:</span>
                <strong className="text-slate-700">{simulationResult?.baselineRetentionRate ?? 0}%</strong>
              </div>
              <div className="w-full bg-slate-200 h-2.5 rounded-full overflow-hidden">
                <div 
                  className="bg-slate-500 h-full rounded-full transition-all duration-300" 
                  style={{ width: `${simulationResult?.baselineRetentionRate || 0}%` }} 
                />
              </div>

              <div className="flex justify-between text-xs pt-1">
                <span className="font-bold text-emerald-700">Projected Retention Rate with {discountPercent}% Offer:</span>
                <strong className="text-emerald-700 font-bold">{simulationResult?.projectedRetentionRate ?? 0}%</strong>
              </div>
              <div className="w-full bg-slate-200 h-2.5 rounded-full overflow-hidden">
                <div 
                  className="bg-emerald-500 h-full rounded-full transition-all duration-300" 
                  style={{ width: `${simulationResult?.projectedRetentionRate || 0}%` }} 
                />
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>Estimated Retention Lift: <strong className="text-emerald-600 font-bold">+{((simulationResult?.projectedRetentionRate || 0) - (simulationResult?.baselineRetentionRate || 0)).toFixed(1)}%</strong></span>
            <span>{loading ? 'Recalculating...' : 'Live portfolio metrics'}</span>
          </div>
        </div>
      </div>

      {/* Elasticity Chart */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">Discount Rate vs Retention Probability</h3>
            <p className="text-xs text-slate-500">Calculated dynamically across your current subscriber pool</p>
          </div>
        </div>

        <div className="h-[260px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={sensitivityData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
              <XAxis dataKey="discount" stroke="#94A3B8" fontSize={11} />
              <YAxis stroke="#94A3B8" fontSize={11} domain={[0, 100]} tickFormatter={(v) => `${v}%`} />
              <Tooltip 
                formatter={(val, name) => [
                  name === 'retention' ? `${val}%` : `$${val}`,
                  name === 'retention' ? 'Retention Probability' : 'Projected Monthly Revenue'
                ]}
                contentStyle={{ backgroundColor: '#1E243B', borderRadius: '8px', color: '#fff', border: 'none', fontSize: '12px' }}
              />
              <Line type="monotone" dataKey="retention" stroke="#2541B2" strokeWidth={3} dot={{ r: 4, fill: '#2541B2' }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
