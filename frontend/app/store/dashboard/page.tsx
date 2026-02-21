'use client';

import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { analyticsApi, offerApi, storeApi, supabase } from '@/lib/api';
import { useAuthStore } from '@/lib/store';
import Navbar from '@/components/shared/Navbar';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { Eye, TrendingUp, ShoppingBag, DollarSign, Plus, BarChart3, Users, Zap, X, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import toast from 'react-hot-toast';

const CHART_COLORS = ['#F59E0B', '#0D9488', '#7C3AED', '#F43F5E'];

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="glass-heavy rounded-xl px-3 py-2 text-xs" style={{ boxShadow: 'var(--shadow-md)' }}>
      <p className="font-heading font-semibold text-[var(--text-primary)] mb-1">{label}</p>
      {payload.map((p: any, i: number) => (
        <p key={i} className="font-mono" style={{ color: p.color }}>{p.name}: <strong>{p.value}</strong></p>
      ))}
    </div>
  );
};

const OFFER_TYPES = [
  { value: 'PERCENT_DISCOUNT', label: '% Discount',  icon: '💸', desc: 'e.g. 30% off all items' },
  { value: 'FLAT_DISCOUNT',    label: '₹ Flat Off',  icon: '🏷',  desc: 'e.g. ₹200 off on ₹500' },
  { value: 'BOGO',             label: 'Buy 1 Get 1', icon: '🎁',  desc: 'Buy one, get one free' },
  { value: 'CASHBACK',         label: 'Cashback',    icon: '💰',  desc: 'e.g. 15% cashback' },
];

function CreateOfferModal({ storeId, onClose, onCreated }: { storeId: string; onClose: () => void; onCreated: () => void }) {
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({
    storeId,
    title: '',
    description: '',
    offerType: '',
    discountValue: '',
    minPurchase: '',
    maxRedemptions: '100',
    maxPerUser: '1',
    validUntil: '',
    terms: '',
    rewardPoints: '10',
    boostBudget: '0',
  });

  const { mutate: createOffer, isPending } = useMutation({
    mutationFn: () => offerApi.createOffer(form),
    onSuccess: () => {
      toast.success('Offer created and live!');
      onCreated();
      onClose();
    },
    onError: (err: any) => toast.error(err?.response?.data?.error || 'Failed to create offer'),
  });

  const canNext = step === 1
    ? form.offerType !== ''
    : step === 2
    ? form.title && form.discountValue && form.validUntil
    : true;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4"
      style={{ background: 'var(--bg-overlay)' }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <motion.div
        initial={{ y: 60, opacity: 0, scale: 0.96 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        exit={{ y: 60, opacity: 0 }}
        transition={{ duration: 0.35, ease: [0.34, 1.56, 0.64, 1] }}
        className="w-full max-w-lg rounded-3xl overflow-hidden"
        style={{ background: 'var(--bg-surface)', boxShadow: 'var(--shadow-xl)', border: '1px solid var(--border-subtle)' }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-[var(--border-subtle)]">
          <div>
            <h2 className="font-heading font-bold text-lg text-[var(--text-primary)]">Create New Offer</h2>
            <p className="font-body text-xs text-[var(--text-muted)] mt-0.5">Step {step} of 3</p>
          </div>
          <button onClick={onClose} className="w-8 h-8 glass rounded-full flex items-center justify-center hover:scale-110 transition-transform">
            <X size={15} className="text-[var(--text-muted)]" />
          </button>
        </div>

        {/* Progress */}
        <div className="h-1 bg-[var(--bg-sunken)] mx-6 mt-0 rounded-full overflow-hidden">
          <motion.div
            className="h-full rounded-full bg-[var(--brand-amber)]"
            animate={{ width: `${(step / 3) * 100}%` }}
            transition={{ duration: 0.4, ease: 'easeOut' }}
          />
        </div>

        <div className="p-6 space-y-5">
          {/* Step 1 — Offer Type */}
          {step === 1 && (
            <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
              <p className="font-heading font-semibold text-sm text-[var(--text-secondary)] mb-4">Choose your offer type</p>
              <div className="grid grid-cols-2 gap-3">
                {OFFER_TYPES.map((t) => (
                  <button
                    key={t.value}
                    onClick={() => setForm({ ...form, offerType: t.value })}
                    className={`p-4 rounded-2xl text-left border-2 transition-all duration-200 ${
                      form.offerType === t.value
                        ? 'border-[var(--brand-amber)] bg-amber-50 dark:bg-amber-900/10'
                        : 'border-[var(--border-subtle)] hover:border-[var(--border-medium)]'
                    }`}
                  >
                    <span className="text-2xl block mb-2">{t.icon}</span>
                    <p className="font-heading font-bold text-sm text-[var(--text-primary)]">{t.label}</p>
                    <p className="font-body text-[10px] text-[var(--text-muted)] mt-0.5">{t.desc}</p>
                  </button>
                ))}
              </div>
            </motion.div>
          )}

          {/* Step 2 — Offer Details */}
          {step === 2 && (
            <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-4">
              <div>
                <label className="block font-body font-semibold text-xs text-[var(--text-secondary)] uppercase tracking-wider mb-1.5">Offer Title *</label>
                <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="input-field px-4 py-3 rounded-xl" placeholder="e.g. 40% Off Weekend Special" />
              </div>
              <div>
                <label className="block font-body font-semibold text-xs text-[var(--text-secondary)] uppercase tracking-wider mb-1.5">Description</label>
                <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="input-field px-4 py-3 rounded-xl resize-none" rows={2} placeholder="Short description for your offer..." />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-body font-semibold text-xs text-[var(--text-secondary)] uppercase tracking-wider mb-1.5">Discount Value *</label>
                  <input type="number" value={form.discountValue} onChange={(e) => setForm({ ...form, discountValue: e.target.value })}
                    className="input-field px-4 py-3 rounded-xl" placeholder={form.offerType === 'FLAT_DISCOUNT' ? '200' : '30'} />
                </div>
                <div>
                  <label className="block font-body font-semibold text-xs text-[var(--text-secondary)] uppercase tracking-wider mb-1.5">Min Purchase (₹)</label>
                  <input type="number" value={form.minPurchase} onChange={(e) => setForm({ ...form, minPurchase: e.target.value })}
                    className="input-field px-4 py-3 rounded-xl" placeholder="0 = no minimum" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-body font-semibold text-xs text-[var(--text-secondary)] uppercase tracking-wider mb-1.5">Valid Until *</label>
                  <input type="datetime-local" value={form.validUntil} onChange={(e) => setForm({ ...form, validUntil: e.target.value })}
                    className="input-field px-4 py-3 rounded-xl" />
                </div>
                <div>
                  <label className="block font-body font-semibold text-xs text-[var(--text-secondary)] uppercase tracking-wider mb-1.5">Max Redemptions</label>
                  <input type="number" value={form.maxRedemptions} onChange={(e) => setForm({ ...form, maxRedemptions: e.target.value })}
                    className="input-field px-4 py-3 rounded-xl" />
                </div>
              </div>
              <div>
                <label className="block font-body font-semibold text-xs text-[var(--text-secondary)] uppercase tracking-wider mb-1.5">Reward Points to Award</label>
                <input type="number" value={form.rewardPoints} onChange={(e) => setForm({ ...form, rewardPoints: e.target.value })}
                  className="input-field px-4 py-3 rounded-xl" />
              </div>
            </motion.div>
          )}

          {/* Step 3 — Boost Preview */}
          {step === 3 && (
            <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-4">
              <p className="font-body text-sm text-[var(--text-secondary)]">Optionally boost this offer to increase visibility in the feed.</p>
              <div>
                <label className="block font-body font-semibold text-xs text-[var(--text-secondary)] uppercase tracking-wider mb-2">
                  Boost Budget: <span className="text-[var(--brand-amber)] font-mono">₹{form.boostBudget}</span>
                </label>
                <input type="range" min="0" max="5000" step="100" value={form.boostBudget}
                  onChange={(e) => setForm({ ...form, boostBudget: e.target.value })}
                  className="w-full accent-amber-500" />
                <div className="flex justify-between font-mono text-[10px] text-[var(--text-muted)] mt-1">
                  <span>₹0 (Organic)</span><span>₹5,000</span>
                </div>
              </div>

              {/* Live preview card */}
              <div className="p-4 rounded-2xl border-2 border-[var(--border-subtle)]">
                <p className="font-body font-semibold text-[10px] uppercase tracking-widest text-[var(--text-muted)] mb-2">Preview</p>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    {parseFloat(form.boostBudget) > 0 && <span className="badge-sponsored mb-2 inline-block">✦ SPONSORED</span>}
                    <p className="font-heading font-bold text-sm text-[var(--text-primary)]">{form.title || 'Your Offer Title'}</p>
                    <p className="font-display font-black text-2xl text-[var(--brand-amber)] mt-1">
                      {form.discountValue || '?'}{form.offerType === 'PERCENT_DISCOUNT' ? '% OFF' : form.offerType === 'FLAT_DISCOUNT' ? '₹ OFF' : ''}
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-teal-50 dark:bg-teal-900/20 border border-teal-200 dark:border-teal-800">
                <p className="font-body text-xs text-[var(--brand-teal)]">
                  {parseFloat(form.boostBudget) > 0
                    ? `✓ Boosted offer will appear in Sponsored placements. Estimated extra reach: ${Math.round(parseFloat(form.boostBudget) * 2.4).toLocaleString()} impressions.`
                    : 'ℹ Organic placement — your offer ranks by relevance and performance score.'}
                </p>
              </div>
            </motion.div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-6 pb-6 flex gap-3">
          {step > 1 && (
            <button onClick={() => setStep(step - 1)} className="btn-ghost flex-1 py-3 rounded-xl text-sm">
              ← Back
            </button>
          )}
          {step < 3 ? (
            <button
              onClick={() => setStep(step + 1)}
              disabled={!canNext}
              className="btn-primary flex-1 py-3 rounded-xl text-sm disabled:opacity-50"
            >
              Continue <ChevronRight size={15} />
            </button>
          ) : (
            <button
              onClick={() => createOffer()}
              disabled={isPending}
              className="btn-primary flex-1 py-3 rounded-xl text-sm disabled:opacity-70"
            >
              {isPending ? 'Publishing...' : '🚀 Publish Offer'}
            </button>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}

export default function StoreDashboard() {
  const { user } = useAuthStore();
  const [period, setPeriod] = useState(30);
  const [showCreateOffer, setShowCreateOffer] = useState(false);
  const queryClient = useQueryClient();

  const { data: analytics, isLoading } = useQuery({
    queryKey: ['store-analytics', period],
    queryFn: () => analyticsApi.getStoreAnalytics(period),
    select: (d) => d.data,
  });

  const stats = analytics?.stats;
  const STAT_CARDS = [
    { label: 'Total Views',     value: stats?.totalViews       ?? '—', icon: Eye,        color: '#F59E0B', change: '+18%' },
    { label: 'Total Claims',    value: stats?.totalClaims      ?? '—', icon: TrendingUp, color: '#0D9488', change: '+24%' },
    { label: 'Conversion Rate', value: stats?.conversionRate   ? `${stats.conversionRate}%` : '—', icon: BarChart3, color: '#7C3AED', change: '+5%' },
    { label: 'Redemptions',     value: stats?.totalRedemptions ?? '—', icon: DollarSign, color: '#F43F5E', change: '+9%' },
  ];

  const pieData = analytics?.offers?.slice(0, 5).map((o: any) => ({
    name: o.title.length > 18 ? o.title.slice(0, 18) + '…' : o.title,
    value: o.redemptionsCount || 0,
  })).filter((d: any) => d.value > 0) || [];

  const storeId = analytics?.store?.id || '';

  const handleUpgrade = async (plan: 'PRO' | 'SPONSORED') => {
    if (!storeId) return;
    try {
      await storeApi.updatePlan(storeId, plan);
    } catch (e) {
      toast.error('Could not start checkout');
    }
  };

  useEffect(() => {
    if (!storeId) return;
    const channel = supabase
      .channel(`store-${storeId}-redemptions`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'coupons',
          filter: 'status=eq.REDEEMED',
        },
        () => {
          toast.success('🎉 New coupon redeemed!');
          queryClient.invalidateQueries({ queryKey: ['store-analytics'] });
        }
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [storeId, queryClient]);

  const sidebarLinks = [
    { icon: BarChart3,  label: 'Dashboard',    href: '/store/dashboard', active: true },
    { icon: ShoppingBag,label: 'My Offers',    href: '/store/offers',    active: false },
    { icon: Zap,        label: 'Ad Campaigns', href: '/store/campaigns', active: false },
    { icon: Users,      label: 'Redemptions',  href: '/store/redemptions',active: false },
    { icon: TrendingUp, label: 'Analytics',    href: '/store/analytics', active: false },
  ];

  return (
    <div className="min-h-screen flex">
      {/* Dark Store Sidebar */}
      <aside className="hidden md:flex flex-col fixed left-0 top-0 bottom-0 w-[240px] z-30"
        style={{ background: '#0C0C0B', borderRight: '1px solid rgba(255,255,255,0.06)' }}>
        <div className="p-5 border-b border-white/5">
          <Link href="/" className="flex items-center gap-2 mb-5">
            <span className="font-heading font-black text-lg" style={{ color: '#F59E0B' }}>GeoOffer</span>
            <span className="text-white/30 font-body text-xs border border-white/10 px-1.5 py-0.5 rounded">Store</span>
          </Link>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 flex items-center justify-center flex-shrink-0">
              <ShoppingBag size={16} style={{ color: '#F59E0B' }} />
            </div>
            <div className="min-w-0">
              <p className="font-heading font-bold text-sm text-white truncate">{analytics?.store?.name || user?.name}</p>
              <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded-full"
                style={{ background: 'rgba(245,158,11,0.15)', color: '#F59E0B' }}>
                {analytics?.store?.plan || 'FREE'}
              </span>
            </div>
          </div>
          {storeId && (
            <div className="mt-3 flex gap-2">
              <button onClick={() => handleUpgrade('PRO')} className="flex-1 py-2 rounded-lg text-[10px] font-bold border border-amber-500/40 text-amber-400 hover:bg-amber-500/10 transition-colors">
                Pro
              </button>
              <button onClick={() => handleUpgrade('SPONSORED')} className="flex-1 py-2 rounded-lg text-[10px] font-bold border border-amber-500/40 text-amber-400 hover:bg-amber-500/10 transition-colors">
                Sponsored
              </button>
            </div>
          )}
        </div>
        <nav className="flex-1 p-4 space-y-1">
          {sidebarLinks.map(({ icon: Icon, label, href, active }) => (
            <Link key={href} href={href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl font-body font-medium text-sm transition-all
                ${active ? 'bg-amber-500/10 border-l-[3px] border-amber-500' : 'hover:bg-white/5'}`}
              style={{ color: active ? '#F59E0B' : 'rgba(255,255,255,0.45)' }}>
              <Icon size={16} /> {label}
            </Link>
          ))}
        </nav>
        <div className="p-4 border-t border-white/5">
          <Link href="/feed" className="flex items-center gap-2 text-white/30 hover:text-white/60 font-body text-xs transition-colors">
            ← Back to User View
          </Link>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 md:ml-[240px]" style={{ background: 'var(--bg-base)' }}>
        <Navbar />
        <main className="pt-[72px] p-6 md:p-8">
          {/* Page Header */}
          <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
            <div>
              <h1 className="font-display font-bold text-3xl text-[var(--text-primary)]">Store Dashboard</h1>
              <p className="font-body text-sm text-[var(--text-muted)] mt-1">
                {analytics?.store?.name} · {analytics?.store?.city}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex items-center glass rounded-xl overflow-hidden">
                {[7, 30, 90].map((d) => (
                  <button key={d} onClick={() => setPeriod(d)}
                    className={`px-3 py-2 font-mono text-xs font-bold transition-all
                      ${period === d ? 'bg-[var(--brand-amber)] text-white' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'}`}>
                    {d}d
                  </button>
                ))}
              </div>
              {storeId && (
                <button onClick={() => setShowCreateOffer(true)} className="btn-primary px-5 py-2.5 rounded-xl text-sm">
                  <Plus size={16} /> New Offer
                </button>
              )}
            </div>
          </div>

          {/* KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            {STAT_CARDS.map((s, i) => (
              <motion.div key={s.label} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.07 }}
                className="card rounded-2xl p-5">
                <div className="flex items-start justify-between mb-4">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: `${s.color}18` }}>
                    <s.icon size={18} style={{ color: s.color }} />
                  </div>
                  <span className="font-body text-xs font-semibold text-[var(--brand-teal)]">{s.change}</span>
                </div>
                <p className="font-mono font-black text-3xl text-[var(--text-primary)] mb-1">
                  {isLoading ? <span className="skeleton inline-block w-16 h-7 rounded" /> : s.value}
                </p>
                <p className="font-body text-xs text-[var(--text-muted)]">{s.label}</p>
              </motion.div>
            ))}
          </div>

          {/* Charts Row */}
          <div className="grid lg:grid-cols-5 gap-6 mb-8">
            {/* Line Chart */}
            <div className="lg:col-span-3 card rounded-2xl p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="font-heading font-bold text-base text-[var(--text-primary)]">Performance Over Time</h3>
                <div className="flex items-center gap-4">
                  {[{ color: '#F59E0B', label: 'Views' }, { color: '#0D9488', label: 'Claims' }].map((l) => (
                    <span key={l.label} className="flex items-center gap-1.5 font-body text-xs text-[var(--text-muted)]">
                      <span className="w-2 h-2 rounded-full" style={{ background: l.color }} /> {l.label}
                    </span>
                  ))}
                </div>
              </div>
              {isLoading ? <div className="skeleton h-52 rounded-xl" /> : (
                <ResponsiveContainer width="100%" height={200}>
                  <LineChart data={analytics?.dailyData || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
                    <XAxis dataKey="date" tick={{ fontSize: 10, fill: 'var(--text-muted)', fontFamily: 'monospace' }} tickLine={false} />
                    <YAxis tick={{ fontSize: 10, fill: 'var(--text-muted)', fontFamily: 'monospace' }} tickLine={false} axisLine={false} />
                    <Tooltip content={<CustomTooltip />} />
                    <Line type="monotone" dataKey="views" stroke="#F59E0B" strokeWidth={2.5} dot={false} name="Views" />
                    <Line type="monotone" dataKey="claims" stroke="#0D9488" strokeWidth={2.5} dot={false} name="Claims" />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </div>

            {/* Pie Chart */}
            <div className="lg:col-span-2 card rounded-2xl p-6">
              <h3 className="font-heading font-bold text-base text-[var(--text-primary)] mb-5">Top Offers</h3>
              {isLoading ? <div className="skeleton h-52 rounded-xl" /> : pieData.length > 0 ? (
                <div className="flex flex-col items-center">
                  <ResponsiveContainer width="100%" height={150}>
                    <PieChart>
                      <Pie data={pieData} cx="50%" cy="50%" innerRadius={40} outerRadius={70} paddingAngle={3} dataKey="value">
                        {pieData.map((_: any, i: number) => (
                          <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip content={<CustomTooltip />} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="w-full space-y-2 mt-2">
                    {pieData.map((item: any, i: number) => (
                      <div key={i} className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: CHART_COLORS[i % CHART_COLORS.length] }} />
                        <p className="font-body text-xs text-[var(--text-secondary)] truncate flex-1">{item.name}</p>
                        <span className="font-mono text-xs font-bold text-[var(--text-primary)]">{item.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="h-52 flex flex-col items-center justify-center gap-2 text-[var(--text-muted)]">
                  <BarChart3 size={32} className="opacity-30" />
                  <p className="font-body text-sm">No data yet</p>
                </div>
              )}
            </div>
          </div>

          {/* Offers + Redemptions */}
          <div className="grid lg:grid-cols-5 gap-6">
            {/* Active Offers */}
            <div className="lg:col-span-2 card rounded-2xl p-6">
              <div className="flex items-center justify-between mb-5">
                <h3 className="font-heading font-bold text-base text-[var(--text-primary)]">Active Offers</h3>
                <button onClick={() => storeId && setShowCreateOffer(true)}
                  className="w-7 h-7 rounded-lg bg-amber-100 dark:bg-amber-900/20 flex items-center justify-center hover:scale-110 transition-transform">
                  <Plus size={14} className="text-[var(--brand-amber)]" />
                </button>
              </div>
              <div className="space-y-3">
                {isLoading ? (
                  Array.from({ length: 3 }).map((_, i) => (
                    <div key={i} className="skeleton h-16 rounded-xl" />
                  ))
                ) : analytics?.offers?.filter((o: any) => o.isActive)?.length > 0 ? (
                  analytics.offers.filter((o: any) => o.isActive).map((offer: any) => {
                    const pct = Math.min(Math.round((offer.redemptionsCount / offer.maxRedemptions) * 100), 100);
                    const remaining = offer.maxRedemptions - offer.redemptionsCount;
                    return (
                      <div key={offer.id} className="p-3.5 rounded-xl border border-[var(--border-subtle)] hover:border-[var(--border-medium)] transition-colors">
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <p className="font-body font-semibold text-sm text-[var(--text-primary)] line-clamp-1 flex-1">{offer.title}</p>
                          <span className="flex-shrink-0 font-mono text-[9px] font-bold px-2 py-0.5 rounded-full"
                            style={{ background: 'var(--brand-teal-lt)', color: 'var(--brand-teal)' }}>
                            LIVE
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full overflow-hidden mb-1" style={{ background: 'var(--bg-sunken)' }}>
                          <div className="h-full rounded-full transition-all" style={{
                            width: `${pct}%`,
                            background: pct > 80 ? 'var(--brand-rose)' : pct > 50 ? 'var(--brand-amber)' : 'var(--brand-teal)',
                          }} />
                        </div>
                        <p className="font-mono text-[10px] text-[var(--text-muted)]">
                          {offer.redemptionsCount}/{offer.maxRedemptions} · {remaining} left
                        </p>
                      </div>
                    );
                  })
                ) : (
                  <div className="py-8 text-center">
                    <ShoppingBag size={32} className="mx-auto text-[var(--text-muted)] opacity-30 mb-3" />
                    <p className="font-body text-sm text-[var(--text-muted)]">No active offers</p>
                    <button onClick={() => storeId && setShowCreateOffer(true)}
                      className="btn-primary px-4 py-2 rounded-xl text-xs mt-3">
                      <Plus size={12} /> Create First Offer
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Recent Redemptions Table */}
            <div className="lg:col-span-3 card rounded-2xl p-6">
              <div className="flex items-center justify-between mb-5">
                <h3 className="font-heading font-bold text-base text-[var(--text-primary)]">Recent Redemptions</h3>
                <span className="font-body text-xs text-[var(--text-muted)]">Last {period} days</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-[var(--border-subtle)]">
                      {['Customer', 'Offer', 'Time', 'Status'].map((h) => (
                        <th key={h} className="text-left pb-3 pr-3 font-body font-bold text-[10px] uppercase tracking-widest text-[var(--text-muted)]">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {isLoading ? (
                      Array.from({ length: 5 }).map((_, i) => (
                        <tr key={i}>
                          {Array.from({ length: 4 }).map((_, j) => (
                            <td key={j} className="py-3 pr-3"><div className="skeleton h-4 rounded w-full" /></td>
                          ))}
                        </tr>
                      ))
                    ) : analytics?.recentRedemptions?.length > 0 ? (
                      analytics.recentRedemptions.map((r: any, i: number) => (
                        <motion.tr key={r.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.04 }}
                          className="hover:bg-[var(--bg-sunken)] transition-colors">
                          <td className="py-3 pr-3">
                            <p className="font-body font-semibold text-sm text-[var(--text-primary)]">{r.user?.name || 'User'}</p>
                          </td>
                          <td className="py-3 pr-3">
                            <p className="font-body text-sm text-[var(--text-secondary)] line-clamp-1 max-w-[140px]">
                              {r.offer?.title}
                            </p>
                          </td>
                          <td className="py-3 pr-3">
                            <p className="font-mono text-xs text-[var(--text-muted)]">
                              {new Date(r.claimedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                            </p>
                          </td>
                          <td className="py-3">
                            <span className="font-mono text-[10px] font-bold px-2 py-1 rounded-full"
                              style={{ background: 'var(--brand-teal-lt)', color: 'var(--brand-teal)' }}>
                              Redeemed
                            </span>
                          </td>
                        </motion.tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={4} className="py-10 text-center">
                          <p className="font-body text-sm text-[var(--text-muted)]">No redemptions yet</p>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </main>
      </div>

      {/* Create Offer Modal */}
      <AnimatePresence>
        {showCreateOffer && storeId && (
          <CreateOfferModal
            storeId={storeId}
            onClose={() => setShowCreateOffer(false)}
            onCreated={() => queryClient.invalidateQueries({ queryKey: ['store-analytics'] })}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
