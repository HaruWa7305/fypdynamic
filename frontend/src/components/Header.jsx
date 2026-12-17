import React, { useState, useEffect } from 'react';
import { Settings, Bell, CheckCircle2, AlertTriangle, Info, X, Clock, HelpCircle } from 'lucide-react';

function formatKLClock() {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kuala_Lumpur',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  }).format(new Date());
}

export default function Header({ title, subtitle, onOpenSettings, onOpenHelp, user, refreshTrigger, activePage }) {
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [klTime, setKlTime] = useState(() => formatKLClock());

  useEffect(() => {
    const timer = setInterval(() => {
      setKlTime(formatKLClock());
    }, 30000);
    return () => clearInterval(timer);
  }, []);

  const loadNotifications = async () => {
    try {
      const token = localStorage.getItem('retainly_token');
      const res = await fetch('/api/notifications', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        const items = data.notifications || [];
        setNotifications(items);
        setUnreadCount(items.length);
      }
    } catch (err) {
      console.error('Failed to fetch notifications:', err);
    }
  };

  useEffect(() => {
    loadNotifications();
  }, [refreshTrigger, activePage]);

  const userInitials = user?.name
    ? user.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()
    : 'MN';

  return (
    <header 
      className="h-[76px] fixed top-0 right-0 left-[260px] text-white flex items-center justify-between px-8 z-20 border-b border-[#1E2548] shadow-sm select-none"
      style={{ backgroundColor: '#0D1230' }}
    >
      {/* Title & Subtitle */}
      <div>
        <h1 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
          {title}
        </h1>
        {subtitle && (
          <p className="text-xs text-slate-300 font-normal mt-0.5">
            {subtitle}
          </p>
        )}
      </div>

      {/* Right Controls */}
      <div className="flex items-center space-x-3 relative">
        {/* Kuala Lumpur GMT+8 Time Badge */}
        <div
          className="hidden lg:flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-[#161D42] border border-[#283264] text-[11px] text-slate-200 font-medium"
          title="Malaysia Time (Asia/Kuala_Lumpur)"
        >
          <Clock className="w-3.5 h-3.5 text-blue-400" />
          <span>{klTime}</span>
          <span className="text-blue-300 font-bold">GMT+8</span>
        </div>

        {/* Notifications Icon */}
        <div className="relative">
          <button
            onClick={() => {
              const next = !showNotifications;
              setShowNotifications(next);
              if (next) {
                loadNotifications();
                setUnreadCount(0);
              }
            }}
            className="p-2.5 rounded-lg text-slate-300 hover:text-white hover:bg-[#1E243B] transition-colors relative"
            title="Notifications"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 bg-blue-500 rounded-full ring-2 ring-[#0D1230]" />
            )}
          </button>

          {/* Notifications Dropdown */}
          {showNotifications && (
            <div className="absolute right-0 mt-3 w-80 bg-white text-slate-800 rounded-xl shadow-2xl border border-slate-200 overflow-hidden z-50 animate-in fade-in slide-in-from-top-2 duration-150">
              <div className="px-4 py-3 bg-slate-900 text-white flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <Bell className="w-4 h-4 text-blue-400" />
                  <span className="font-semibold text-sm">Notifications</span>
                </div>
                <button 
                  onClick={() => setShowNotifications(false)}
                  className="text-slate-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
                {notifications.length === 0 ? (
                  <div className="p-4 text-center text-xs text-slate-500">
                    All caught up! No active alerts.
                  </div>
                ) : (
                  notifications.map((n) => (
                    <div key={n.id} className="p-3.5 hover:bg-slate-50 transition-colors flex space-x-3">
                      <div className="mt-0.5 flex-shrink-0">
                        {n.type === 'warning' && <AlertTriangle className="w-4 h-4 text-amber-500" />}
                        {n.type === 'info' && <Info className="w-4 h-4 text-blue-500" />}
                        {n.type === 'success' && <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
                      </div>
                      <div className="flex-1 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-slate-900">{n.title}</span>
                          <span className="text-[10px] text-slate-400">{n.time}</span>
                        </div>
                        <p className="text-slate-600 mt-0.5 leading-relaxed">{n.desc}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="p-2 text-center bg-slate-50 border-t border-slate-100 text-[11px] text-slate-500">
                Real-Time System Alerts
              </div>
            </div>
          )}
        </div>

        {/* Help Icon */}
        {onOpenHelp && (
          <button
            onClick={onOpenHelp}
            className="p-2.5 rounded-lg text-slate-300 hover:text-white hover:bg-[#1E243B] transition-colors"
            title="Help & Client Q&A"
          >
            <HelpCircle className="w-5 h-5" />
          </button>
        )}

        {/* Settings Icon */}
        <button
          onClick={onOpenSettings}
          className="p-2.5 rounded-lg text-slate-300 hover:text-white hover:bg-[#1E243B] transition-colors"
          title="System Settings"
        >
          <Settings className="w-5 h-5" />
        </button>

        {/* User Mini Avatar & Info */}
        <div className="flex items-center pl-3 border-l border-slate-700/60 space-x-3">
          {user?.avatar_url ? (
            <img
              src={user.avatar_url}
              alt={user.name || 'User avatar'}
              className="w-9 h-9 rounded-full object-cover border border-blue-400/40 shadow-sm"
            />
          ) : (
            <div className="w-9 h-9 rounded-full bg-blue-600 border border-blue-400/40 flex items-center justify-center font-bold text-sm text-white shadow-sm">
              {userInitials}
            </div>
          )}
          <div className="hidden md:block text-left">
            <div className="text-xs font-semibold text-white leading-tight">
              {user?.name || 'Muhammad Nabil'}
            </div>
            <div className="text-[11px] text-slate-400">
              {user?.role || 'Business Owner'}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
