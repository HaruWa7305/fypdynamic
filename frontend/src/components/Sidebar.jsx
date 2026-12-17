import React from 'react';
import { 
  LayoutDashboard, 
  Users, 
  PieChart, 
  Sparkles, 
  BarChart3, 
  Database, 
  FileText, 
  Settings, 
  HelpCircle,
  UserCircle, 
  LogOut 
} from 'lucide-react';
import WaveLogo from './WaveLogo';

export default function Sidebar({ activePage, setActivePage, onLogout, user }) {
  const mainNavItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'customers', label: 'Customers', icon: Users },
    { id: 'segmentation', label: 'Segmentation', icon: PieChart },
    { id: 'recommendations', label: 'Recommendations', icon: Sparkles },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'data-integration', label: 'Data Integration', icon: Database },
    { id: 'reports', label: 'Reports', icon: FileText },
    { id: 'settings', label: 'Settings', icon: Settings },
    { id: 'help', label: 'Help & Q&A', icon: HelpCircle },
  ];

  const bottomNavItems = [
    { id: 'profile', label: 'Profile', icon: UserCircle },
    { id: 'logout', label: 'Log Out', icon: LogOut, action: onLogout },
  ];

  const userInitials = user?.name
    ? user.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()
    : 'MN';

  return (
    <aside 
      className="w-[260px] min-w-[260px] max-w-[260px] h-screen fixed left-0 top-0 text-white flex flex-col z-30 shadow-xl select-none"
      style={{ backgroundColor: '#343C5B' }}
    >
      {/* Top Branding */}
      <div className="p-5 border-b border-[#475177]">
        <div className="flex items-center space-x-3 mb-1">
          <WaveLogo className="w-9 h-9 flex-shrink-0" />
          <span className="font-extrabold text-2xl tracking-wide text-white">RETAINLY</span>
        </div>
        <p className="text-xs text-slate-300 font-medium pl-1 tracking-tight">
          Smarter Pricing, Better Decision
        </p>
      </div>

      {/* Main Nav Items */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        <div className="text-[11px] font-semibold text-slate-400 px-3 pb-2 uppercase tracking-wider">
          Main Menu
        </div>
        {mainNavItems.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActivePage(item.id)}
              className={`w-full flex items-center space-x-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 ${
                isActive
                  ? 'text-white shadow-sm font-semibold'
                  : 'text-slate-200 hover:text-white hover:bg-[#2B324D]'
              }`}
              style={{
                backgroundColor: isActive ? '#1E243B' : 'transparent',
              }}
            >
              <Icon className={`w-5 h-5 ${isActive ? 'text-blue-400' : 'text-slate-300'}`} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Thin Horizontal Divider */}
      <div className="px-4">
        <hr className="border-t border-[#4A557D] opacity-60" />
      </div>

      {/* Bottom Nav Items */}
      <div className="p-3 space-y-1">
        {bottomNavItems.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              onClick={() => {
                if (item.action) {
                  item.action();
                } else {
                  setActivePage(item.id);
                }
              }}
              className={`w-full flex items-center space-x-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 ${
                isActive
                  ? 'text-white font-semibold'
                  : 'text-slate-200 hover:text-white hover:bg-[#2B324D]'
              }`}
              style={{
                backgroundColor: isActive ? '#1E243B' : 'transparent',
              }}
            >
              <Icon className={`w-5 h-5 ${isActive ? 'text-blue-400' : 'text-slate-300'}`} />
              <span>{item.label}</span>
            </button>
          );
        })}

        {/* Small Active User Badge */}
        {user && (
          <div className="mt-3 px-3 py-2 rounded-lg bg-[#252B44] flex items-center space-x-2.5 border border-[#3E476B]">
            {user.avatar_url ? (
              <img
                src={user.avatar_url}
                alt={user.name || 'User avatar'}
                className="w-7 h-7 rounded-full object-cover flex-shrink-0 border border-blue-400/50"
              />
            ) : (
              <div className="w-7 h-7 rounded-full bg-blue-600 flex items-center justify-center font-bold text-xs text-white flex-shrink-0">
                {userInitials}
              </div>
            )}
            <div className="overflow-hidden">
              <div className="text-xs font-semibold text-white truncate">{user.name || 'Muhammad Nabil'}</div>
              <div className="text-[10px] text-slate-300 truncate">{user.role || 'Business Owner'}</div>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
