import React, { useState, useEffect } from 'react';
import { 
  DollarSign, 
  Users, 
  Activity, 
  ShieldCheck, 
  Database,
  RefreshCw
} from 'lucide-react';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  PieChart, Pie, Cell, BarChart, Bar 
} from 'recharts';

export default function Dashboard({ onNavigateTo }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('retainly_token');
      const res = await fetch('/api/dashboard/stats', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const json = await res.json();
      setData(json);
    } catch (err) {
      console.error('Error fetching dashboard stats:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const segmentColors = {
    'Loyal': '#3B82F6',
    'Active': '#10B981',
    'At Risk': '#EF4444',
    'New': '#8B5CF6',
    'Inactive': '#94A3B8'
  };

  if (loading && !data) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] space-y-4">
        <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm text-slate-500 font-medium">Loading Dashboard Overview...</p>
      </div>
    );
  }

  const { summary, planBreakdown, segmentBreakdown, revenueTrend, activeSource } = data || {};

  return (
    <div className="space-y-6">
      {/* Top Synchronized Source Status Strip */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <div className="flex items-center space-x-2.5 text-xs text-slate-600">
          <Database className="w-4 h-4 text-blue-600" />
          {activeSource ? (
            <span>
              Active Data Source: <strong className="text-slate-900">{activeSource.source_name}</strong>
              {activeSource.last_sync_at && (
                <span className="text-slate-400 ml-2">
                  &bull; Last synced: {String(activeSource.last_sync_at).slice(0, 16)} (GMT+8)
                </span>
              )}
            </span>
          ) : (
            <span>Showing active subscription portfolio data</span>
          )}
        </div>

        <button
          onClick={fetchDashboardData}
          className="px-3 py-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition flex items-center space-x-1.5 text-xs font-semibold"
          title="Refresh Metrics"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Data</span>
        </button>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* Card 1: MRR */}
        <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm hover:shadow-md transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Monthly Recurring Rev</span>
            <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-black text-slate-900">${summary?.currentMRR?.toLocaleString() || '0.00'}</div>
            <div className="text-xs text-slate-500 font-medium mt-1">
              From {summary?.activeCustomers || 0} active subscriptions
            </div>
          </div>
        </div>

        {/* Card 2: Customers */}
        <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm hover:shadow-md transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Subscriptions</span>
            <div className="w-9 h-9 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-black text-slate-900">{summary?.totalCustomers || 0}</div>
            <div className="flex items-center text-xs text-slate-500 mt-1">
              <span className="font-semibold text-slate-700">{summary?.activeCustomers || 0} Active</span>
              <span className="mx-1">&bull;</span>
              <span className="text-amber-600 font-semibold">{summary?.atRiskCustomers || 0} At Risk</span>
            </div>
          </div>
        </div>

        {/* Card 3: Retention Rate */}
        <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm hover:shadow-md transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Retention Rate</span>
            <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-black text-slate-900">{summary?.retentionRate ?? 0}%</div>
            <div className="flex items-center text-xs text-slate-500 mt-1">
              <span>Churn Rate: </span>
              <span className="font-semibold text-rose-600 ml-1">{summary?.churnRate ?? 0}%</span>
            </div>
          </div>
        </div>

        {/* Card 4: Avg Engagement Score */}
        <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm hover:shadow-md transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Avg Engagement</span>
            <div className="w-9 h-9 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center">
              <Activity className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-black text-slate-900">{summary?.avgEngagement ?? 0} / 100</div>
            <div className="flex items-center text-xs text-emerald-600 font-medium mt-1">
              <span>Overall subscriber health score</span>
            </div>
          </div>
        </div>
      </div>

      {/* Analytics Visualizations Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left: Revenue & Retention Trajectory */}
        <div className="lg:col-span-8 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">Revenue & Retention Trajectory</h3>
              <p className="text-xs text-slate-500">Monthly recurring revenue overview</p>
            </div>
            <span className="text-xs font-medium text-slate-500 bg-slate-100 px-2.5 py-1 rounded-md">
              MRR Trend ($)
            </span>
          </div>

          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={revenueTrend} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2541B2" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#2541B2" stopOpacity={0.0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                <XAxis dataKey="month" stroke="#94A3B8" fontSize={11} tickLine={false} />
                <YAxis stroke="#94A3B8" fontSize={11} tickLine={false} tickFormatter={(v) => `$${v}`} />
                <Tooltip 
                  formatter={(val) => [`$${Number(val).toFixed(2)}`, 'MRR']} 
                  contentStyle={{ backgroundColor: '#1E243B', borderRadius: '8px', color: '#fff', border: 'none', fontSize: '12px' }}
                />
                <Area type="monotone" dataKey="revenue" stroke="#2541B2" strokeWidth={2.5} fillOpacity={1} fill="url(#colorRev)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Right: Customer Segment Distribution */}
        <div className="lg:col-span-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-base font-bold text-slate-900">Segmentation Distribution</h3>
              <button 
                onClick={() => onNavigateTo('segmentation')}
                className="text-xs text-blue-600 hover:underline font-semibold"
              >
                View Details
              </button>
            </div>
            <p className="text-xs text-slate-500 mb-4">Customer distribution by segment</p>

            <div className="h-[200px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={segmentBreakdown}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={4}
                    dataKey="count"
                    nameKey="segment_name"
                  >
                    {segmentBreakdown?.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={segmentColors[entry.segment_name] || '#64748B'} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#1E243B', borderRadius: '8px', color: '#fff', border: 'none', fontSize: '12px' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 mt-2 pt-3 border-t border-slate-100 text-xs">
            {segmentBreakdown?.map((s) => (
              <div key={s.segment_name} className="flex items-center space-x-2">
                <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: segmentColors[s.segment_name] || '#94A3B8' }} />
                <span className="text-slate-600 truncate">{s.segment_name}: <strong className="text-slate-900">{s.count}</strong></span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Subscription Plans Breakdown (Clean Full Width) */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">Subscription Plans Breakdown</h3>
            <p className="text-xs text-slate-500">
              {planBreakdown?.length > 0
                ? planBreakdown.map(p => `${p.plan_name} ($${Number(p.monthly_price).toFixed(2)})`).join(' • ')
                : 'Active plans and monthly recurring revenue contribution'}
            </p>
          </div>
          <button
            onClick={() => onNavigateTo('customers')}
            className="text-xs font-semibold text-blue-600 hover:underline self-start sm:self-auto"
          >
            View All Customers &rarr;
          </button>
        </div>

        <div className="h-[240px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={planBreakdown} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
              <XAxis dataKey="plan_name" stroke="#94A3B8" fontSize={11} />
              <YAxis stroke="#94A3B8" fontSize={11} />
              <Tooltip 
                formatter={(val, name) => [name === 'revenue' ? `$${Number(val).toFixed(2)}` : val, name === 'revenue' ? 'MRR Contribution' : 'Subscribers']}
                contentStyle={{ backgroundColor: '#1E243B', borderRadius: '8px', color: '#fff', border: 'none', fontSize: '12px' }}
              />
              <Bar dataKey="count" fill="#3B82F6" radius={[4, 4, 0, 0]} name="Subscribers" />
              <Bar dataKey="revenue" fill="#10B981" radius={[4, 4, 0, 0]} name="revenue" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="mt-4 pt-3 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs text-slate-600">
          {planBreakdown?.map(p => (
            <div key={p.plan_name} className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex items-center justify-between">
              <div>
                <span className="font-bold text-slate-900 block">{p.plan_name}</span>
                <span className="text-[11px] text-slate-400">{p.count} subscribers</span>
              </div>
              <span className="font-bold text-emerald-700">${p.revenue ? Number(p.revenue).toFixed(2) : '0.00'}/mo</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
