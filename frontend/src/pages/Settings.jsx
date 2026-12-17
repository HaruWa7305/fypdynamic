import React, { useState, useEffect } from 'react';
import {
  Settings as SettingsIcon,
  Save,
  CheckCircle2,
  Bell,
  AlertTriangle,
  Sliders,
  ShieldCheck,
  Zap
} from 'lucide-react';

export default function Settings({ onSettingsSaved }) {
  const [settings, setSettings] = useState({
    autoRecommendDiscounts: true,
    autoApplyEnabled: false,
    autoApplyMaxDiscount: 20,
    autoGenerateAuditReport: true,
    atRiskAlerts: true,
    paymentFailureAlerts: true,
    recommendationAlerts: true,
    dataSyncAlerts: true,
    churnSpikeThreshold: 10
  });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  const loadSettings = async () => {
    try {
      const token = localStorage.getItem('retainly_token');
      const res = await fetch('/api/settings', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.settings) {
        setSettings({
          autoRecommendDiscounts: data.settings.autoRecommendDiscounts ?? true,
          autoApplyEnabled: data.settings.autoApplyEnabled ?? false,
          autoApplyMaxDiscount: data.settings.autoApplyMaxDiscount ?? 20,
          autoGenerateAuditReport: data.settings.autoGenerateAuditReport ?? true,
          atRiskAlerts: data.settings.atRiskAlerts ?? true,
          paymentFailureAlerts: data.settings.paymentFailureAlerts ?? true,
          recommendationAlerts: data.settings.recommendationAlerts ?? true,
          dataSyncAlerts: data.settings.dataSyncAlerts ?? true,
          churnSpikeThreshold: data.settings.churnSpikeThreshold ?? 10
        });
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadSettings();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    try {
      const token = localStorage.getItem('retainly_token');
      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          ...settings,
          currency: 'USD ($)'
        })
      });
      const data = await res.json();
      setMessage(data.message || 'Settings saved successfully!');
      if (onSettingsSaved) onSettingsSaved();
      setTimeout(() => setMessage(''), 5500);
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const notificationOptions = [
    {
      key: 'atRiskAlerts',
      title: 'At-Risk Subscriber Alerts',
      desc: 'Show an alert in your top notification bell when subscribers drop into the At-Risk segment'
    },
    {
      key: 'paymentFailureAlerts',
      title: 'Failed Payment Alerts',
      desc: 'Notify when failed or overdue subscription payments are detected across customer accounts'
    },
    {
      key: 'recommendationAlerts',
      title: 'Pricing Recommendation & Auto-Apply Alerts',
      desc: 'Notify when new personalized offers or Auto-Apply audit batches are ready to review'
    },
    {
      key: 'dataSyncAlerts',
      title: 'Database & CSV Sync Alerts',
      desc: 'Show connection status, real-time sync updates, and connection errors for client databases'
    }
  ];

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Top Banner */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <SettingsIcon className="w-5 h-5 text-blue-600" />
            <span>Notification &amp; Automation Preferences</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure notification alerts and automated pricing guardrails (Currency: USD $ • Timezone: GMT+8 Kuala Lumpur)
          </p>
        </div>
      </div>

      {message && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium flex items-center space-x-2">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
          <span>{message}</span>
        </div>
      )}

      {/* Form Card */}
      <form onSubmit={handleSave} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-7 space-y-6">
        
        {/* Notifications Section */}
        <div>
          <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-4 pb-2 border-b border-slate-100 flex items-center gap-2">
            <Bell className="w-4 h-4 text-blue-600" />
            <span>System Notifications</span>
          </h3>

          <div className="space-y-3">
            {notificationOptions.map((item) => (
              <label
                key={item.key}
                className="flex items-center justify-between p-3.5 bg-slate-50 rounded-xl cursor-pointer hover:bg-slate-100/70 transition"
              >
                <div className="pr-4">
                  <span className="text-xs font-bold text-slate-900 block">{item.title}</span>
                  <span className="text-[11px] text-slate-500">{item.desc}</span>
                </div>
                <input
                  type="checkbox"
                  checked={!!settings[item.key]}
                  onChange={(e) => setSettings({ ...settings, [item.key]: e.target.checked })}
                  className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500 flex-shrink-0"
                />
              </label>
            ))}

            {/* Churn Rate Threshold Alert */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 bg-amber-50/70 border border-amber-200/70 rounded-xl">
              <div className="flex items-start space-x-2.5">
                <AlertTriangle className="w-4 h-4 text-amber-600 mt-0.5 flex-shrink-0" />
                <div>
                  <span className="text-xs font-bold text-slate-900 block">Churn Rate Warning Threshold</span>
                  <span className="text-[11px] text-slate-600">
                    Trigger a high-churn warning alert when portfolio churn reaches or exceeds this percentage
                  </span>
                </div>
              </div>
              <select
                value={settings.churnSpikeThreshold}
                onChange={(e) => setSettings({ ...settings, churnSpikeThreshold: Number(e.target.value) })}
                className="bg-white border border-amber-300 rounded-lg px-3 py-2 text-xs font-bold text-slate-800 focus:outline-none focus:border-blue-500"
              >
                <option value={5}>5% Churn</option>
                <option value={10}>10% Churn</option>
                <option value={15}>15% Churn</option>
                <option value={20}>20% Churn</option>
              </select>
            </div>
          </div>
        </div>

        {/* Automation & Auto-Apply Guardrails */}
        <div>
          <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-4 pb-2 border-b border-slate-100 flex items-center gap-2">
            <Sliders className="w-4 h-4 text-blue-600" />
            <span>Pricing Automation &amp; Auto-Apply Guardrails</span>
          </h3>

          <div className="space-y-3">
            <label className="flex items-center justify-between p-3.5 bg-slate-50 rounded-xl cursor-pointer hover:bg-slate-100/70 transition">
              <div className="pr-4">
                <span className="text-xs font-bold text-slate-900 block">Automatic Pricing Recommendations</span>
                <span className="text-[11px] text-slate-500">
                  Refresh tailored retention and loyalty recommendations automatically when client data is synced
                </span>
              </div>
              <input
                type="checkbox"
                checked={!!settings.autoRecommendDiscounts}
                onChange={(e) => setSettings({ ...settings, autoRecommendDiscounts: e.target.checked })}
                className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500 flex-shrink-0"
              />
            </label>

            {/* Enable Auto-Apply Under Cap */}
            <div className={`p-4 rounded-xl border transition space-y-4 ${
              settings.autoApplyEnabled
                ? 'bg-blue-50/70 border-blue-200'
                : 'bg-slate-50 border-slate-200'
            }`}>
              <label className="flex items-center justify-between cursor-pointer">
                <div className="flex items-start space-x-2.5 pr-4">
                  <Zap className={`w-4 h-4 mt-0.5 flex-shrink-0 ${settings.autoApplyEnabled ? 'text-blue-600' : 'text-slate-400'}`} />
                  <div>
                    <span className="text-xs font-bold text-slate-900 block">
                      Enable Auto-Apply Under Discount Cap
                    </span>
                    <span className="text-[11px] text-slate-600">
                      Automatically apply pending pricing offers whose discount is within your cap; offers above the cap stay Pending for manual approval and every action is recorded in Decision Audit History.
                    </span>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={!!settings.autoApplyEnabled}
                  onChange={(e) => setSettings({ ...settings, autoApplyEnabled: e.target.checked })}
                  className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500 flex-shrink-0"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-slate-200/70">
                <div className="flex items-center justify-between bg-white p-3 rounded-lg border border-slate-200">
                  <div>
                    <span className="text-xs font-bold text-slate-800 block">Max Auto-Apply Discount Cap</span>
                    <span className="text-[10px] text-slate-500">Offers above this % require manual review</span>
                  </div>
                  <select
                    value={settings.autoApplyMaxDiscount}
                    onChange={(e) => setSettings({ ...settings, autoApplyMaxDiscount: Number(e.target.value) })}
                    className="bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-bold text-blue-800 focus:outline-none focus:border-blue-500"
                  >
                    <option value={10}>≤ 10%</option>
                    <option value={15}>≤ 15%</option>
                    <option value={20}>≤ 20%</option>
                    <option value={25}>≤ 25%</option>
                    <option value={30}>≤ 30%</option>
                  </select>
                </div>

                <label className="flex items-center justify-between bg-white p-3 rounded-lg border border-slate-200 cursor-pointer">
                  <div className="flex items-start space-x-2 pr-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-600 mt-0.5 flex-shrink-0" />
                    <div>
                      <span className="text-xs font-bold text-slate-800 block">Auto-Generate Audit Report</span>
                      <span className="text-[10px] text-slate-500">Create timestamped report in Reports tab</span>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={!!settings.autoGenerateAuditReport}
                    onChange={(e) => setSettings({ ...settings, autoGenerateAuditReport: e.target.checked })}
                    className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500 flex-shrink-0"
                  />
                </label>
              </div>
            </div>
          </div>
        </div>

        {/* Action Button */}
        <div className="pt-4 border-t border-slate-100 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 rounded-lg text-white font-semibold text-xs shadow-md hover:brightness-110 active:scale-95 transition flex items-center space-x-2 disabled:opacity-50"
            style={{ backgroundColor: '#2541B2' }}
          >
            {saving ? (
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <>
                <Save className="w-4 h-4" />
                <span>Save Settings</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
