import React from 'react';
import {
  Eye,
  Building2,
  Mail,
  MessageCircle,
  Download,
  TrendingUp,
  Database,
  RefreshCw,
} from 'lucide-react';

export const AnalyticsTab = ({ analytics, dbStatus, onReconnectDb, reconnecting }) => {
  if (!analytics) {
    return <div className="p-8 text-center text-sm text-slate-500">Loading analytics...</div>;
  }

  const { kpis = {}, topProperties = [], recentEvents = [], categoryBreakdown = [] } = analytics;
  const maxCatCount = Math.max(1, ...categoryBreakdown.map((c) => c.count || 0));

  const cards = [
    { label: 'Total Properties', value: kpis.totalProperties ?? 0, icon: Building2, color: 'bg-blue-50 text-[#0B1E4B]' },
    { label: 'Total Page Views', value: kpis.totalPageViews ?? 0, icon: Eye, color: 'bg-amber-50 text-[#F39C12]' },
    { label: 'Property Views', value: kpis.totalPropertyViews ?? 0, icon: TrendingUp, color: 'bg-cyan-50 text-cyan-700' },
    { label: 'Total Enquiries', value: kpis.totalEnquiries ?? 0, icon: Mail, color: 'bg-emerald-50 text-emerald-700' },
    { label: 'WhatsApp Clicks', value: kpis.totalWhatsappClicks ?? 0, icon: MessageCircle, color: 'bg-green-50 text-green-700' },
    { label: 'Floorplan Requests', value: kpis.totalFloorplanRequests ?? 0, icon: Download, color: 'bg-purple-50 text-purple-700' },
  ];

  return (
    <div className="space-y-6">
      {/* PostgreSQL Connection Banner */}
      <div
        className={`rounded-lg border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
          dbStatus?.connected
            ? 'bg-emerald-50 border-emerald-200'
            : 'bg-amber-50 border-amber-200'
        }`}
      >
        <div className="flex items-start gap-3">
          <Database
            className={`w-5 h-5 mt-0.5 shrink-0 ${
              dbStatus?.connected ? 'text-emerald-600' : 'text-[#F39C12]'
            }`}
          />
          <div>
            <h3 className="text-sm font-bold text-[#0B1E4B]">
              PostgreSQL Status:{' '}
              <span className={dbStatus?.connected ? 'text-emerald-700' : 'text-amber-700'}>
                {dbStatus?.connected ? 'Connected' : 'Local Preview Mode (Set DATABASE_URL in server/.env)'}
              </span>
            </h3>
            <p className="text-xs text-slate-600 mt-0.5">
              {dbStatus?.connected
                ? `Host: ${dbStatus.host} | Database: ${dbStatus.database}`
                : 'Add your PostgreSQL connection URI (DATABASE_URL) to server/.env and click Test / Reconnect to persist live data.'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onReconnectDb}
          disabled={reconnecting}
          className="inline-flex items-center gap-2 bg-[#0B1E4B] hover:bg-[#162F6A] text-white text-xs font-semibold px-4 py-2 rounded shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${reconnecting ? 'animate-spin' : ''}`} />
          <span>{reconnecting ? 'Checking...' : 'Test / Reconnect DB'}</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="bg-white rounded-lg border border-slate-200 p-5 shadow-sm flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-slate-500">{c.label}</p>
                <p className="text-2xl font-extrabold text-[#0B1E4B] mt-1 font-heading">{c.value}</p>
              </div>
              <div className={`w-11 h-11 rounded-lg flex items-center justify-center ${c.color}`}>
                <Icon className="w-5 h-5" />
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Top Properties */}
        <div className="lg:col-span-7 bg-white rounded-lg border border-slate-200 p-5 shadow-sm">
          <h3 className="text-base font-bold text-[#0B1E4B] font-heading mb-4">Top Performing Properties</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-3">Property</th>
                  <th className="py-2 px-2">Category</th>
                  <th className="py-2 px-2">Price</th>
                  <th className="py-2 px-2 text-right">Views</th>
                  <th className="py-2 pl-2 text-right">Enquiries</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {topProperties.map((p) => (
                  <tr key={p.slug}>
                    <td className="py-2.5 pr-3 font-semibold text-[#0B1E4B]">{p.title}</td>
                    <td className="py-2.5 px-2 text-slate-600">{p.category}</td>
                    <td className="py-2.5 px-2 text-[#F39C12] font-semibold">{p.priceDisplay}</td>
                    <td className="py-2.5 px-2 text-right font-bold">{p.viewsCount || 0}</td>
                    <td className="py-2.5 pl-2 text-right font-bold text-emerald-700">{p.enquiriesCount || 0}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Category Breakdown */}
        <div className="lg:col-span-5 bg-white rounded-lg border border-slate-200 p-5 shadow-sm">
          <h3 className="text-base font-bold text-[#0B1E4B] font-heading mb-4">Inventory by Category</h3>
          <div className="space-y-3">
            {categoryBreakdown.map((cat) => (
              <div key={cat.category}>
                <div className="flex justify-between text-xs font-medium text-slate-700 mb-1">
                  <span>{cat.category}</span>
                  <span>{cat.count}</span>
                </div>
                <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#F39C12] rounded-full"
                    style={{ width: `${Math.round((cat.count / maxCatCount) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Activity Log */}
      <div className="bg-white rounded-lg border border-slate-200 p-5 shadow-sm">
        <h3 className="text-base font-bold text-[#0B1E4B] font-heading mb-3">Recent Visitor Events</h3>
        <div className="divide-y divide-slate-100 text-xs">
          {recentEvents.length === 0 ? (
            <p className="text-slate-500 py-3">No tracked events yet.</p>
          ) : (
            recentEvents.map((ev) => (
              <div key={ev._id} className="py-2 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-[#FEF3E2] text-[#F39C12] font-semibold uppercase text-[10px]">
                    {ev.eventType.replace('_', ' ')}
                  </span>
                  <span className="font-medium text-[#0B1E4B]">{ev.propertyTitle || ev.path}</span>
                </div>
                <span className="text-slate-400">{new Date(ev.createdAt).toLocaleString()}</span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
