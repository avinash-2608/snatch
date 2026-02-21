'use client';

import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { rewardsApi } from '@/lib/api';
import Navbar from '@/components/shared/Navbar';
import Sidebar from '@/components/shared/Sidebar';
import { Star, Gift, TrendingUp, ArrowUpRight, ArrowDownLeft } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

function CountUp({ target, duration = 1200 }: { target: number; duration?: number }) {
  const [val, setVal] = useState(0);
  const start = useRef(Date.now());
  useEffect(() => {
    const tick = () => {
      const elapsed = Date.now() - start.current;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setVal(Math.round(eased * target));
      if (progress < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, [target, duration]);
  return <>{val.toLocaleString()}</>;
}

const TIER_INFO: Record<string, { label: string; emoji: string; color: string; threshold: number }> = {
  BRONZE: { label: 'Bronze',  emoji: '🥉', color: '#CD7F32', threshold: 500 },
  SILVER: { label: 'Silver',  emoji: '🥈', color: '#C0C0C0', threshold: 2000 },
  GOLD:   { label: 'Gold',    emoji: '🥇', color: '#FFD700', threshold: 2000 },
};

export default function RewardsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['wallet'],
    queryFn: () => rewardsApi.getWallet(),
    select: (d) => d.data.wallet,
  });

  const tier = data?.tier || 'BRONZE';
  const tierInfo = TIER_INFO[tier];
  const nextTier = tier === 'BRONZE' ? TIER_INFO.SILVER : tier === 'SILVER' ? TIER_INFO.GOLD : null;
  const progress = nextTier ? Math.min(((data?.rewardPoints || 0) / nextTier.threshold) * 100, 100) : 100;
  const circumference = 2 * Math.PI * 54;

  const EARN_WAYS = [
    { icon: '🛍', label: 'Claim any offer',     pts: '+10 pts' },
    { icon: '✓',  label: 'Redeem a coupon',     pts: '+25 pts' },
    { icon: '👥', label: 'Refer a friend',       pts: '+100 pts' },
    { icon: '⭐', label: 'Rate a store',         pts: '+5 pts' },
  ];

  return (
    <div className="min-h-screen" style={{ background: 'var(--bg-base)' }}>
      <Navbar />
      <div className="flex pt-[72px]">
        <Sidebar />
        <main className="flex-1 md:ml-[280px]">
          {/* Hero band */}
          <div className="relative overflow-hidden px-6 py-12 text-center"
            style={{ background: 'linear-gradient(135deg, #0C0C0B 0%, #1C1A14 50%, #0C0C0B 100%)' }}>
            <div className="mesh-orb-amber" style={{ top: '-6rem', left: '50%', transform: 'translateX(-50%)' }} />
            <div className="relative z-10">
              <p className="font-body font-semibold text-sm text-white/40 mb-3 uppercase tracking-widest">Your Reward Balance</p>
              <p className="font-mono font-black text-6xl md:text-7xl mb-2" style={{ color: '#F59E0B' }}>
                {isLoading ? '—' : <CountUp target={data?.rewardPoints || 0} />}
              </p>
              <p className="font-body text-white/40 mb-6">points</p>

              {/* Tier badge + progress ring */}
              <div className="flex justify-center mb-6">
                <div className="relative flex items-center justify-center w-32 h-32">
                  <svg className="absolute" width="128" height="128" viewBox="0 0 128 128">
                    <circle cx="64" cy="64" r="54" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="8" />
                    <circle cx="64" cy="64" r="54" fill="none" stroke={tierInfo.color}
                      strokeWidth="8" strokeLinecap="round"
                      strokeDasharray={circumference}
                      strokeDashoffset={circumference * (1 - progress / 100)}
                      transform="rotate(-90 64 64)"
                      style={{ transition: 'stroke-dashoffset 1.2s cubic-bezier(0.34,1.56,0.64,1)' }}
                    />
                  </svg>
                  <div className="text-center z-10">
                    <span className="text-3xl">{tierInfo.emoji}</span>
                    <p className="font-heading font-bold text-xs text-white mt-1">{tierInfo.label}</p>
                  </div>
                </div>
              </div>

              {nextTier && (
                <div className="max-w-xs mx-auto">
                  <p className="font-body text-xs text-white/30 mb-2">
                    {(data?.rewardPoints || 0).toLocaleString()} / {nextTier.threshold.toLocaleString()} pts to {nextTier.label}
                  </p>
                  <div className="h-2 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.08)' }}>
                    <motion.div
                      className="h-full rounded-full"
                      initial={{ width: 0 }}
                      animate={{ width: `${progress}%` }}
                      transition={{ duration: 1.2, ease: [0.34,1.56,0.64,1] }}
                      style={{ background: `linear-gradient(90deg, ${tierInfo.color}, ${nextTier.color})` }}
                    />
                  </div>
                </div>
              )}
              {tier === 'GOLD' && (
                <p className="font-heading font-bold text-sm text-yellow-400 mt-3">🏆 Maximum tier achieved!</p>
              )}
            </div>
          </div>

          <div className="max-w-2xl mx-auto px-4 md:px-6 py-8 space-y-8">
            {/* Earn ways */}
            <section>
              <h2 className="font-heading font-bold text-lg text-[var(--text-primary)] mb-4">Ways to Earn</h2>
              <div className="grid grid-cols-2 gap-3">
                {EARN_WAYS.map((w) => (
                  <div key={w.label} className="card rounded-2xl p-4 flex items-center gap-3">
                    <span className="text-2xl">{w.icon}</span>
                    <div>
                      <p className="font-body font-semibold text-sm text-[var(--text-primary)]">{w.label}</p>
                      <p className="font-mono text-xs font-bold text-[var(--brand-teal)]">{w.pts}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Transaction history */}
            <section>
              <h2 className="font-heading font-bold text-lg text-[var(--text-primary)] mb-4">Transaction History</h2>
              <div className="card rounded-2xl overflow-hidden">
                {isLoading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <div key={i} className="flex items-center gap-4 p-4 border-b border-[var(--border-subtle)]">
                      <div className="skeleton w-10 h-10 rounded-xl flex-shrink-0" />
                      <div className="flex-1 space-y-2"><div className="skeleton h-3 w-32 rounded" /><div className="skeleton h-3 w-20 rounded" /></div>
                      <div className="skeleton h-5 w-16 rounded" />
                    </div>
                  ))
                ) : data?.transactions?.length > 0 ? (
                  data.transactions.map((tx: any, i: number) => (
                    <motion.div
                      key={tx.id}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.04 }}
                      className="flex items-center gap-4 p-4 border-b border-[var(--border-subtle)] hover:bg-[var(--bg-sunken)] transition-colors"
                    >
                      <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                        style={{ background: tx.type === 'earn' ? 'var(--brand-teal-lt)' : 'rgba(244,63,94,0.10)' }}>
                        {tx.type === 'earn'
                          ? <ArrowDownLeft size={16} style={{ color: 'var(--brand-teal)' }} />
                          : <ArrowUpRight size={16} style={{ color: 'var(--brand-rose)' }} />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-body font-semibold text-sm text-[var(--text-primary)] truncate capitalize">
                          {tx.source?.toLowerCase().replace(/_/g, ' ') || 'Reward'}
                        </p>
                        <p className="font-mono text-xs text-[var(--text-muted)]">
                          {new Date(tx.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-mono font-black text-sm"
                          style={{ color: tx.type === 'earn' ? 'var(--brand-teal)' : 'var(--brand-rose)' }}>
                          {tx.type === 'earn' ? '+' : ''}{tx.points} pts
                        </p>
                        <p className="font-mono text-[10px] text-[var(--text-muted)]">Bal: {tx.balanceAfter}</p>
                      </div>
                    </motion.div>
                  ))
                ) : (
                  <div className="py-12 text-center">
                    <Star size={32} className="mx-auto text-[var(--text-muted)] opacity-30 mb-3" />
                    <p className="font-body text-sm text-[var(--text-muted)]">No transactions yet. Claim your first offer!</p>
                  </div>
                )}
              </div>
            </section>
          </div>
        </main>
      </div>
    </div>
  );
}
