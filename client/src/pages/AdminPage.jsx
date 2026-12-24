import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  LayoutDashboard,
  Building2,
  Mail,
  Globe,
  LogOut,
  Loader2,
} from 'lucide-react';
import { api } from '../utils/api';
import { useSite } from '../context/SiteContext';
import { SeoHead } from '../components/SeoHead';
import { AnalyticsTab } from '../components/admin/AnalyticsTab';
import { PropertiesTab } from '../components/admin/PropertiesTab';
import { EnquiriesTab } from '../components/admin/EnquiriesTab';
import { WebsiteCmsTab } from '../components/admin/WebsiteCmsTab';
import { AdminLogin } from '../components/admin/AdminAuth';

export const AdminPage = () => {
  const { properties, refreshSiteData } = useSite();
  const [user, setUser] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [activeTab, setActiveTab] = useState('analytics');
  const [analytics, setAnalytics] = useState(null);
  const [dbStatus, setDbStatus] = useState(null);
  const [enquiries, setEnquiries] = useState([]);
  const [smtpConfigured, setSmtpConfigured] = useState(false);
  const [reconnecting, setReconnecting] = useState(false);

  const loadAdminData = useCallback(async () => {
    try {
      const [anRes, enqRes] = await Promise.all([api.get('/analytics/dashboard'), api.get('/enquiries')]);
      setAnalytics(anRes.data);
      setDbStatus(anRes.data.db);
      setEnquiries(enqRes.data.enquiries || []);
      setSmtpConfigured(Boolean(enqRes.data.smtpConfigured));
    } catch {
      // Handled via auth check if token invalid
    }
  }, []);

  useEffect(() => {
    const checkSession = async () => {
      const token = localStorage.getItem('sunlight_admin_token');
      if (!token) {
        setCheckingAuth(false);
        return;
      }
      try {
        const res = await api.get('/auth/me');
        setUser(res.data.user);
        setDbStatus(res.data.db);
        await loadAdminData();
      } catch {
        localStorage.removeItem('sunlight_admin_token');
        setUser(null);
      } finally {
        setCheckingAuth(false);
      }
    };
    checkSession();
  }, [loadAdminData]);

  const handleSignedIn = async (data) => {
    localStorage.setItem('sunlight_admin_token', data.token);
    setUser(data.user);
    await loadAdminData();
  };

  const handleLogout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // ignore network issue on logout
    }
    localStorage.removeItem('sunlight_admin_token');
    setUser(null);
    setAnalytics(null);
    setEnquiries([]);
  };

  const handleReconnectDb = async () => {
    setReconnecting(true);
    try {
      const res = await api.post('/auth/reconnect-db');
      setDbStatus(res.data.status);
      await refreshSiteData();
      await loadAdminData();
    } finally {
      setReconnecting(false);
    }
  };

  if (checkingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F4F5F7]">
        <Loader2 className="w-8 h-8 text-[#0B1E4B] animate-spin" />
      </div>
    );
  }

  if (!user) {
    return <AdminLogin onSignedIn={handleSignedIn} />;
  }

  const navItems = [
    { id: 'analytics', label: 'Analytics Dashboard', icon: LayoutDashboard },
    { id: 'properties', label: 'Properties & Pictures', icon: Building2 },
    { id: 'enquiries', label: `Enquiries (${enquiries.length})`, icon: Mail },
    { id: 'cms', label: 'Update Website & SMTP', icon: Globe },
  ];

  return (
    <>
      <SeoHead title="Admin Dashboard | Sunlight Realtors" description="Sunlight Realtors Admin Panel" path="/admin" />
      <div className="min-h-screen bg-[#F4F5F7] flex flex-col">
        {/* Top Admin Header */}
        <header className="bg-[#0B1E4B] text-white border-b-4 border-[#F39C12] px-3 sm:px-6 h-16 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 sm:gap-4 min-w-0">
            <Link to="/" className="bg-white p-1 sm:p-1.5 rounded shrink-0">
              <img src="/images/sunlight-logo-2026.jpg" alt="Sunlight Realtors" className="h-10 sm:h-12 w-auto bg-white rounded object-contain" />
            </Link>
            <div className="min-w-0">
              <h1 className="font-bold text-sm sm:text-base font-heading">Sunlight Admin Console</h1>
              <p className="text-[11px] text-slate-300 truncate">Signed in as {user.email}</p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <Link
              to="/"
              className="hidden sm:inline-flex items-center gap-1.5 text-xs bg-white/10 hover:bg-white/20 px-3 py-2 rounded"
            >
              View Live Site
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 text-xs bg-[#F39C12] hover:bg-[#D9820B] text-white font-semibold px-3.5 py-2 rounded"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Logout</span>
            </button>
          </div>
        </header>

        {/* Tabs Navigation */}
        <div className="bg-white border-b border-slate-200 px-4 sm:px-6">
          <div className="max-w-7xl mx-auto flex overflow-x-auto gap-1 sm:gap-4">
            {navItems.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-4 py-3.5 text-xs sm:text-sm font-semibold border-b-2 whitespace-nowrap transition-colors ${
                    isActive
                      ? 'border-[#F39C12] text-[#0B1E4B]'
                      : 'border-transparent text-slate-500 hover:text-[#0B1E4B]'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-[#F39C12]' : ''}`} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Tab Body */}
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8">
          {activeTab === 'analytics' && (
            <AnalyticsTab
              analytics={analytics}
              dbStatus={dbStatus}
              onReconnectDb={handleReconnectDb}
              reconnecting={reconnecting}
            />
          )}
          {activeTab === 'properties' && (
            <PropertiesTab
              properties={properties}
              onRefresh={async () => {
                await refreshSiteData();
                await loadAdminData();
              }}
            />
          )}
          {activeTab === 'enquiries' && (
            <EnquiriesTab
              enquiries={enquiries}
              smtpConfigured={smtpConfigured}
              onRefresh={loadAdminData}
            />
          )}
          {activeTab === 'cms' && (
            <WebsiteCmsTab
              onSiteUpdated={async () => {
                await refreshSiteData();
                await loadAdminData();
              }}
            />
          )}
        </main>
      </div>
    </>
  );
};
