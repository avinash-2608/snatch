'use client';

import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { adminApi, analyticsApi, supabase } from '@/lib/api';
import Navbar from '@/components/shared/Navbar';
import { Check, X, AlertTriangle, BarChart3, Users, ShoppingBag, Zap, Shield, FileText, Settings, TrendingUp } from 'lucide-react';
import toast from 'react-hot-toast';

const ADMIN_SIDEBAR = [
  { icon: BarChart3,    label: 'Overview',      href: '/admin/panel',        active: true },
  { icon: ShoppingBag, label: 'Store Approvals',href: '/admin/stores',       active: false },
  { icon: Users,       label: 'Users',          href: '/admin/users',        active: false },
  { icon: Shield,      label: 'Fraud Alerts',   href: '/admin/fraud',        active: false },
  { icon: FileText,    label: 'Audit Logs',     href: '/admin/audit',        active: false },
  { icon: Settings,    label: 'Commission',     href: '/admin/commission',   active: false },
];

function StatCard({ label, value, icon: Icon, color, change, isLoading }: any) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl p-5 relative overflow-hidden"
      style={{ background: '#141413', border: '1px solid rgba(255,255,255,0.06)', boxShadow: '0 8px 32px rgba(0,0,0,0.4)' }}
    >
      <div className="absolute top-0 right-0 w-32 h-32 rounded-full opacity-10"
        style={{ background: `radial-gradient(circle, ${color} 0%, transparent 70%)`, transform: 'translate(30%, -30%)' }} />
      <div className="flex items-start justify-between mb-4 relative">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: `${color}18` }}>
          <Icon size={18} style={{ color }} />
        </div>
        {change && (
          <span className="font-mono text-xs font-bold" style={{ color: '#0D9488' }}>
            {change}
          </span>
        )}
      </div>
      <p className="font-mono font-black text-3xl text-white mb-1">
        {isLoading ? <span className="inline-block w-16 h-7 rounded skeleton" /> : value?.toLocaleString() || '0'}
      </p>
      <p className="font-body text-xs" style={{ color: 'rgba(255,255,255,0.35)' }}>{label}</p>
    </motion.div>
  );
}

function StoreApprovalCard({ store, onApprove, onReject }: any) {
  const [loading, setLoading] = useState<string | null>(null);
  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 20 }}
      className="rounded-2xl p-5"
      style={{ background: '#1C1C1A', border: '1px solid rgba(255,255,255,0.06)' }}
    >
      <div className="flex items-start gap-4">
        <div className="w-12 h-12 rounded-xl flex-shrink-0 overflow-hidden"
          style={{ background: 'rgba(245,158,11,0.1)' }}>
          {store.logoUrl ? (
            <img src={store.logoUrl} alt={store.name} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <ShoppingBag size={18} style={{ color: '#F59E0B' }} />
            </div>
          )}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2 mb-1">
            <p className="font-heading font-bold text-sm text-white">{store.name}</p>
            <span className="font-mono text-[9px] px-2 py-0.5 rounded-full flex-shrink-0"
              style={{ background: 'rgba(245,158,11,0.15)', color: '#F59E0B' }}>
              PENDING
            </span>
          </div>
          <p className="font-body text-xs mb-1" style={{ color: 'rgba(255,255,255,0.45)' }}>
            {store.category} · {store.city}
          </p>
          <p className="font-body text-xs" style={{ color: 'rgba(255,255,255,0.30)' }}>
            {store.address}
          </p>
        </div>
      </div>
      <div className="flex gap-2 mt-4">
        <button
          onClick={() => { setLoading('reject'); onReject(store.id).finally(() => setLoading(null)); }}
          disabled={!!loading}
          className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl font-body font-semibold text-sm transition-all disabled:opacity-50"
          style={{ background: 'rgba(244,63,94,0.10)', color: '#F43F5E', border: '1px solid rgba(244,63,94,0.20)' }}
        >
          {loading === 'reject' ? '...' : <><X size={14} /> Reject</>}
        </button>
        <button
          onClick={() => { setLoading('approve'); onApprove(store.id).finally(() => setLoading(null)); }}
          disabled={!!loading}
          className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl font-body font-semibold text-sm transition-all disabled:opacity-50"
          style={{ background: 'rgba(13,148,136,0.15)', color: '#0D9488', border: '1px solid rgba(13,148,136,0.25)' }}
        >
          {loading === 'approve' ? '...' : <><Check size={14} /> Approve</>}
        </button>
      </div>
    </motion.div>
  );
}

export default function AdminPanel() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<'overview' | 'stores' | 'audit'>('overview');

  useEffect(() => {
    const channel = supabase
      .channel('fraud-alerts')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'audit_logs',
          filter: 'action=ilike.%SUSPICIOUS%',
        },
        (payload: { new: { action?: string } }) => {
          toast.error(`⚠️ Fraud Alert: ${payload.new?.action ?? 'Suspicious activity'}`);
          queryClient.invalidateQueries({ queryKey: ['platform-stats'] });
        }
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);

  const { data: platformStats, isLoading: statsLoading } = useQuery({
    queryKey: ['platform-stats'],
    queryFn: () => analyticsApi.getPlatformAnalytics(),
    select: (d) => d.data.stats,
    refetchInterval: 30000,
  });

  const { data: pendingStores, isLoading: storesLoading } = useQuery({
    queryKey: ['pending-stores'],
    queryFn: () => adminApi.getPendingStores(),
    select: (d) => d.data.stores,
  });

  const { data: auditLogs } = useQuery({
    queryKey: ['audit-logs'],
    queryFn: () => adminApi.getAuditLogs({ page: 0 }),
    select: (d) => d.data.logs,
    enabled: activeTab === 'audit',
  });

  const approveMutation = useMutation({
    mutationFn: (id: string) => adminApi.approveStore(id),
    onSuccess: () => { toast.success('Store approved!'); queryClient.invalidateQueries({ queryKey: ['pending-stores', 'platform-stats'] }); },
    onError: () => toast.error('Failed to approve'),
  });

  const rejectMutation = useMutation({
    mutationFn: (id: string) => adminApi.rejectStore(id),
    onSuccess: () => { toast.success('Store rejected'); queryClient.invalidateQueries({ queryKey: ['pending-stores'] }); },
    onError: () => toast.error('Failed to reject'),
  });

  const STAT_CARDS = [
    { label: 'Total Users',      value: platformStats?.totalUsers,       icon: Users,       color: '#F59E0B', change: '+8.2%' },
    { label: 'Active Stores',    value: platformStats?.totalStores,       icon: ShoppingBag, color: '#0D9488', change: '+15%' },
    { label: 'Live Offers',      value: platformStats?.totalOffers,       icon: Zap,         color: '#7C3AED', change: '+12%' },
    { label: 'Total Redemptions',value: platformStats?.totalRedemptions,  icon: TrendingUp,  color: '#F43F5E', change: '+19%' },
    { label: 'Pending Approval', value: platformStats?.pendingStores,     icon: AlertTriangle,color: '#FBBF24', change: null },
    { label: 'Fraud Alerts',     value: platformStats?.fraudAlerts,       icon: Shield,      color: '#F43F5E', change: null },
  ];

  const ACTION_COLOR: Record<string, string> = {
    USER_REGISTERED: '#0D9488', COUPON_CLAIMED: '#F59E0B', COUPON_REDEEMED: '#0D9488',
    STORE_APPROVED: '#0D9488', STORE_REJECTED: '#F43F5E', SUSPICIOUS_CLAIM_ATTEMPT: '#F43F5E',
    OFFER_CREATED: '#F59E0B', USER_SUSPENDED: '#F43F5E', DOUBLE_REDEMPTION_ATTEMPT: '#F43F5E',
  };

  return (
    <div className="min-h-screen flex" style={{ background: '#0C0C0B' }}>
      {/* Admin Sidebar */}
      <aside className="hidden md:flex flex-col fixed left-0 top-0 bottom-0 w-[240px] z-30"
        style={{ background: '#080808', borderRight: '1px solid rgba(255,255,255,0.04)' }}>
        <div className="p-5 border-b border-white/5">
          <div className="flex items-center gap-2 mb-1">
            <span className="font-heading font-black text-lg" style={{ color: '#F59E0B' }}>GeoOffer</span>
          </div>
          <span className="font-mono text-[10px] px-2 py-0.5 rounded-full"
            style={{ background: 'rgba(244,63,94,0.15)', color: '#F43F5E', border: '1px solid rgba(244,63,94,0.25)' }}>
            SUPER ADMIN
          </span>
        </div>
        <nav className="flex-1 p-4 space-y-1">
          {ADMIN_SIDEBAR.map(({ icon: Icon, label, href, active }) => (
            <button key={href}
              onClick={() => {
                if (href.includes('stores')) setActiveTab('stores');
                else if (href.includes('audit')) setActiveTab('audit');
                else setActiveTab('overview');
              }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl font-body font-medium text-sm transition-all text-left
                ${(active || (href === '/admin/panel' && activeTab === 'overview') || (href === '/admin/stores' && activeTab === 'stores') || (href === '/admin/audit' && activeTab === 'audit'))
                  ? 'bg-rose-500/10 border-l-[3px] border-rose-500 text-rose-400'
                  : 'text-white/40 hover:text-white/70 hover:bg-white/5'}`}>
              <Icon size={16} /> {label}
              {label === 'Store Approvals' && (platformStats?.pendingStores || 0) > 0 && (
                <span className="ml-auto font-mono text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-amber-500/20 text-amber-400">
                  {platformStats?.pendingStores}
                </span>
              )}
            </button>
          ))}
        </nav>
        <div className="p-4 border-t border-white/5">
          <p className="font-mono text-[10px]" style={{ color: 'rgba(255,255,255,0.20)' }}>
            v1.0.0 · {new Date().toLocaleDateString()}
          </p>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 md:ml-[240px]">
        <Navbar />
        <main className="pt-[72px] p-6 md:p-8">
          {/* Header */}
          <div className="flex items-center justify-between mb-8">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <h1 className="font-display font-bold text-3xl text-white">Admin Command Center</h1>
                <span className="w-2 h-2 rounded-full bg-[#0D9488] animate-pulse" />
              </div>
              <p className="font-body text-sm" style={{ color: 'rgba(255,255,255,0.30)' }}>
                Real-time platform overview · Auto-refreshes every 30s
              </p>
            </div>
          </div>

          {/* Tab buttons */}
          <div className="flex gap-2 mb-8">
            {(['overview', 'stores', 'audit'] as const).map((t) => (
              <button key={t} onClick={() => setActiveTab(t)}
                className={`px-5 py-2.5 rounded-xl font-body font-semibold text-sm capitalize transition-all
                  ${activeTab === t
                    ? 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                    : 'text-white/40 hover:text-white/70 border border-transparent hover:border-white/10'}`}>
                {t === 'stores' ? `Store Approvals${(platformStats?.pendingStores || 0) > 0 ? ` (${platformStats?.pendingStores})` : ''}` : t.charAt(0).toUpperCase() + t.slice(1)}
              </button>
            ))}
          </div>

          {/* ── OVERVIEW TAB ── */}
          {activeTab === 'overview' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
                {STAT_CARDS.map((s, i) => (
                  <motion.div key={s.label} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07 }}>
                    <StatCard {...s} isLoading={statsLoading} />
                  </motion.div>
                ))}
              </div>

              {/* Quick Actions */}
              <div className="grid md:grid-cols-3 gap-4">
                {[
                  { label: 'Review Pending Stores', action: () => setActiveTab('stores'), color: '#F59E0B', count: platformStats?.pendingStores },
                  { label: 'View Audit Logs', action: () => setActiveTab('audit'), color: '#7C3AED', count: null },
                  { label: 'Fraud Alert Review', action: () => {}, color: '#F43F5E', count: platformStats?.fraudAlerts },
                ].map((item) => (
                  <button key={item.label} onClick={item.action}
                    className="p-5 rounded-2xl text-left transition-all hover:scale-[1.02] group"
                    style={{ background: `${item.color}08`, border: `1px solid ${item.color}20` }}>
                    <div className="flex items-center justify-between mb-3">
                      <span className="font-mono text-lg font-black" style={{ color: item.color }}>
                        {item.count !== null && item.count !== undefined ? item.count : '→'}
                      </span>
                    </div>
                    <p className="font-heading font-bold text-sm text-white group-hover:translate-x-1 transition-transform">{item.label}</p>
                  </button>
                ))}
              </div>
            </motion.div>
          )}

          {/* ── STORE APPROVALS TAB ── */}
          {activeTab === 'stores' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <div className="flex items-center justify-between mb-6">
                <h2 className="font-heading font-bold text-xl text-white">Pending Store Approvals</h2>
                <span className="font-mono text-sm" style={{ color: 'rgba(255,255,255,0.35)' }}>
                  {pendingStores?.length || 0} pending
                </span>
              </div>
              {storesLoading ? (
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <div key={i} className="h-40 rounded-2xl skeleton" style={{ background: '#1C1C1A' }} />
                  ))}
                </div>
              ) : pendingStores?.length > 0 ? (
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                  <AnimatePresence>
                    {pendingStores.map((store: any) => (
                      <StoreApprovalCard
                        key={store.id}
                        store={store}
                        onApprove={(id: string) => approveMutation.mutateAsync(id)}
                        onReject={(id: string) => rejectMutation.mutateAsync(id)}
                      />
                    ))}
                  </AnimatePresence>
                </div>
              ) : (
                <div className="py-20 text-center">
                  <Check size={48} className="mx-auto mb-4 opacity-30" style={{ color: '#0D9488' }} />
                  <p className="font-heading font-bold text-xl text-white mb-2">All caught up!</p>
                  <p className="font-body text-sm" style={{ color: 'rgba(255,255,255,0.35)' }}>No pending store approvals</p>
                </div>
              )}
            </motion.div>
          )}

          {/* ── AUDIT LOG TAB ── */}
          {activeTab === 'audit' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <h2 className="font-heading font-bold text-xl text-white mb-6">Audit Log</h2>
              <div className="rounded-2xl overflow-hidden" style={{ border: '1px solid rgba(255,255,255,0.06)', background: '#0A0A09' }}>
                {/* Terminal Header */}
                <div className="flex items-center gap-2 px-5 py-3 border-b border-white/5">
                  {['#F43F5E', '#F59E0B', '#0D9488'].map((c, i) => (
                    <div key={i} className="w-3 h-3 rounded-full" style={{ background: c }} />
                  ))}
                  <span className="ml-2 font-mono text-[10px]" style={{ color: 'rgba(255,255,255,0.20)' }}>
                    audit_log.stream — live
                  </span>
                  <span className="ml-auto w-2 h-2 rounded-full bg-teal-500 animate-pulse" />
                </div>
                <div className="p-5 space-y-2 font-mono text-xs max-h-[500px] overflow-y-auto">
                  {auditLogs?.length > 0 ? auditLogs.map((log: any, i: number) => (
                    <motion.div
                      key={log.id}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.03 }}
                      className="flex items-start gap-3 py-1.5 border-b border-white/5"
                    >
                      <span style={{ color: 'rgba(255,255,255,0.20)' }} className="flex-shrink-0 tabular-nums">
                        {new Date(log.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                      </span>
                      <span className="font-bold flex-shrink-0 w-28 truncate"
                        style={{ color: ACTION_COLOR[log.action] || '#A8A69F' }}>
                        {log.action}
                      </span>
                      <span style={{ color: 'rgba(255,255,255,0.50)' }} className="flex-shrink-0">
                        {log.actorRole || 'SYSTEM'}
                      </span>
                      <span style={{ color: 'rgba(255,255,255,0.30)' }}>
                        {log.actor?.name || log.actorId?.slice(0, 8) || 'system'}
                      </span>
                      <span style={{ color: 'rgba(255,255,255,0.20)' }} className="ml-auto flex-shrink-0">
                        {log.resourceType}:{log.resourceId?.slice(0, 8) || '—'}
                      </span>
                    </motion.div>
                  )) : (
                    <div className="py-10 text-center" style={{ color: 'rgba(255,255,255,0.30)' }}>
                      Waiting for events...
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </main>
      </div>
    </div>
  );
}
