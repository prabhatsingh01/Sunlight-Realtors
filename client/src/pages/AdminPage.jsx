import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  LayoutDashboard,
  Building2,
  Mail,
  Globe,
  LogOut,
  Lock,
  Loader2,
  ArrowLeft,
} from 'lucide-react';
import { api } from '../utils/api';
import { useSite } from '../context/SiteContext';
import { SeoHead } from '../components/SeoHead';
import { AnalyticsTab } from '../components/admin/AnalyticsTab';
import { PropertiesTab } from '../components/admin/PropertiesTab';
import { EnquiriesTab } from '../components/admin/EnquiriesTab';
import { WebsiteCmsTab } from '../components/admin/WebsiteCmsTab';

export const AdminPage = () => {
  const { properties, refreshSiteData } = useSite();
  const [user, setUser] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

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

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoggingIn(true);
    setLoginError('');
    try {
      const res = await api.post('/auth/login', loginForm);
      localStorage.setItem('sunlight_admin_token', res.data.token);
      setUser(res.data.user);
      await loadAdminData();
    } catch (err) {
      setLoginError(err.response?.data?.message || 'Invalid credentials');
    } finally {
      setLoggingIn(false);
    }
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
    return (
      <>
        <SeoHead title="Admin Login | Sunlight Realtors" description="Secure Admin Portal for Sunlight Realtors." path="/admin" />
        <div className="min-h-screen bg-[#050D24] flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-md w-full shadow-2xl overflow-hidden border-t-4 border-[#F39C12]">
            <div className="bg-[#0B1E4B] text-white p-7 text-center">
              <img src="/images/sunlight-logo-2026.jpg" alt="Sunlight Realtors" className="h-24 mx-auto bg-white p-1.5 rounded mb-3 object-contain" />
              <h1 className="text-xl font-bold font-heading flex items-center justify-center gap-2">
                <Lock className="w-4 h-4 text-[#F39C12]" /> Admin Portal Login
              </h1>
              <p className="text-xs text-slate-300 mt-1">Manage properties, website content, enquiries &amp; analytics</p>
            </div>
            <form onSubmit={handleLogin} className="p-7 space-y-4">
              {loginError && (
                <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded">{loginError}</div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Admin Email</label>
                <input
                  type="email"
                  required
                  value={loginForm.email}
                  onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })}
                  placeholder="admin@sunlightrealtors.in"
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded text-sm focus:outline-none focus:border-[#0B1E4B]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
                <input
                  type="password"
                  required
                  value={loginForm.password}
                  onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                  placeholder="Enter admin password"
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded text-sm focus:outline-none focus:border-[#0B1E4B]"
                />
              </div>
              <button
                type="submit"
                disabled={loggingIn}
                className="w-full bg-[#F39C12] hover:bg-[#D9820B] text-white font-bold py-3 rounded transition-colors flex items-center justify-center gap-2"
              >
                {loggingIn && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{loggingIn ? 'Signing In...' : 'Sign In to Dashboard'}</span>
              </button>
              <div className="pt-2 text-center">
                <Link to="/" className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-[#0B1E4B]">
                  <ArrowLeft className="w-3.5 h-3.5" /> Return to Public Website
                </Link>
              </div>
            </form>
          </div>
        </div>
      </>
    );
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
        <header className="bg-[#0B1E4B] text-white border-b-4 border-[#F39C12] px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link to="/" className="bg-white p-1.5 rounded">
              <img src="/images/sunlight-logo-2026.jpg" alt="Sunlight Realtors" className="h-12 w-auto bg-white rounded object-contain" />
            </Link>
            <div>
              <h1 className="font-bold text-sm sm:text-base font-heading">Sunlight Admin Console</h1>
              <p className="text-[11px] text-slate-300">Signed in as {user.email}</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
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
