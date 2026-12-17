import React, { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Customers from './pages/Customers';
import Segmentation from './pages/Segmentation';
import Recommendations from './pages/Recommendations';
import Analytics from './pages/Analytics';
import DataIntegration from './pages/DataIntegration';
import Reports from './pages/Reports';
import Settings from './pages/Settings';
import Profile from './pages/Profile';
import Help from './pages/Help';

export default function App() {
  const [user, setUser] = useState(null);
  const [activePage, setActivePage] = useState('dashboard');
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [dataSyncCounter, setDataSyncCounter] = useState(0);

  useEffect(() => {
    const savedToken = localStorage.getItem('retainly_token');
    const savedUser = localStorage.getItem('retainly_user');

    if (savedToken && savedUser) {
      try {
        setUser(JSON.parse(savedUser));
        // Refresh profile from server to keep avatar_url/name synced
        fetch('/api/auth/me', { headers: { 'Authorization': `Bearer ${savedToken}` } })
          .then(r => r.ok ? r.json() : null)
          .then(data => {
            if (data?.user) {
              setUser(data.user);
              localStorage.setItem('retainly_user', JSON.stringify(data.user));
            }
          })
          .catch(() => {});
      } catch (e) {
        console.error('Failed to parse saved user', e);
      }
    }
    setLoadingInitial(false);
  }, []);

  const handleLoginSuccess = (userData) => {
    setUser(userData);
    setActivePage('dashboard');
    setDataSyncCounter(c => c + 1);
  };

  const handleLogout = () => {
    localStorage.removeItem('retainly_token');
    localStorage.removeItem('retainly_user');
    setUser(null);
    setActivePage('dashboard');
  };

  const handleProfileUpdated = (updatedUser) => {
    setUser(updatedUser);
    localStorage.setItem('retainly_user', JSON.stringify(updatedUser));
  };

  const handleDataSynced = () => {
    setDataSyncCounter(c => c + 1);
  };

  if (loadingInitial) {
    return (
      <div className="min-h-screen bg-[#0D1230] flex items-center justify-center text-white">
        <div className="w-8 h-8 border-3 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    return <Login onLoginSuccess={handleLoginSuccess} />;
  }

  const pageMetadata = {
    dashboard: {
      title: 'Dashboard',
      subtitle: 'Subscription revenue, retention, and customer health overview'
    },
    customers: {
      title: 'Customers',
      subtitle: 'Search, filter, and manage your subscriber directory'
    },
    segmentation: {
      title: 'Recalculate Segments',
      subtitle: 'Update customer segments based on the latest data and rules'
    },
    recommendations: {
      title: 'Recommendations',
      subtitle: 'Personalized pricing offers and retention discounts'
    },
    analytics: {
      title: 'Analytics',
      subtitle: 'Analyze pricing impact on retention and monthly revenue'
    },
    'data-integration': {
      title: 'Data Integration',
      subtitle: 'Connect and manage your client database or CSV imports'
    },
    reports: {
      title: 'Reports',
      subtitle: 'Generate, view, and export subscription performance summaries'
    },
    settings: {
      title: 'Settings',
      subtitle: 'Manage notification alerts and Auto-Apply guardrails'
    },
    help: {
      title: 'Help & Client Q&A',
      subtitle: 'Ask questions and browse guides on connecting databases, automation, and reporting'
    },
    profile: {
      title: 'User Profile',
      subtitle: 'Manage your profile photo, account details, and role'
    }
  };

  const currentPage = pageMetadata[activePage] || {
    title: 'RETAINLY',
    subtitle: 'Smarter Pricing, Better Decision'
  };

  return (
    <div className="min-h-screen bg-[#F3F5F9] text-slate-800 flex">
      {/* Fixed Left Sidebar (260px) */}
      <Sidebar 
        activePage={activePage} 
        setActivePage={setActivePage} 
        onLogout={handleLogout}
        user={user}
      />

      {/* Main Content Area */}
      <div className="flex-1 ml-[260px] min-h-screen flex flex-col">
        {/* Fixed Top Header Bar (#0D1230) */}
        <Header 
          title={currentPage.title} 
          subtitle={currentPage.subtitle} 
          onOpenSettings={() => setActivePage('settings')}
          onOpenHelp={() => setActivePage('help')}
          user={user}
          refreshTrigger={dataSyncCounter}
          activePage={activePage}
        />

        {/* Scrollable Page Body */}
        <main className="flex-1 mt-[76px] p-8 overflow-y-auto max-w-[1600px] w-full mx-auto">
          {activePage === 'dashboard' && <Dashboard onNavigateTo={setActivePage} key={`dash-${dataSyncCounter}`} />}
          {activePage === 'customers' && <Customers key={`cust-${dataSyncCounter}`} />}
          {activePage === 'segmentation' && <Segmentation key={`seg-${dataSyncCounter}`} />}
          {activePage === 'recommendations' && <Recommendations onNavigateTo={setActivePage} key={`rec-${dataSyncCounter}`} />}
          {activePage === 'analytics' && <Analytics key={`ana-${dataSyncCounter}`} />}
          {activePage === 'data-integration' && (
            <DataIntegration onDataSynced={handleDataSynced} onNavigateTo={setActivePage} />
          )}
          {activePage === 'reports' && <Reports key={`rep-${dataSyncCounter}`} />}
          {activePage === 'settings' && <Settings onSettingsSaved={handleDataSynced} />}
          {activePage === 'help' && <Help />}
          {activePage === 'profile' && (
            <Profile user={user} onProfileUpdated={handleProfileUpdated} />
          )}
        </main>
      </div>
    </div>
  );
}
