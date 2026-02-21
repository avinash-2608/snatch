'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuthStore } from '@/lib/store';
import { Home, Star, Ticket, Trophy, Map, Settings, Crown } from 'lucide-react';

const NAV_ITEMS = [
  { icon: Home,   label: 'Discover',   href: '/feed' },
  { icon: Star,   label: 'My Offers',  href: '/offers' },
  { icon: Ticket, label: 'Coupons',    href: '/coupons' },
  { icon: Trophy, label: 'Rewards',    href: '/rewards' },
  { icon: Map,    label: 'Explore Map',href: '/map' },
  { icon: Settings,label: 'Settings', href: '/settings' },
];

const TIER_COLORS: Record<string, string> = {
  BRONZE: 'text-amber-600',
  SILVER: 'text-slate-400',
  GOLD:   'text-yellow-400',
};

const TIER_NEXT: Record<string, { name: string; threshold: number }> = {
  BRONZE: { name: 'Silver', threshold: 500 },
  SILVER: { name: 'Gold',   threshold: 2000 },
  GOLD:   { name: 'Gold',   threshold: 2000 },
};

export default function Sidebar() {
  const pathname = usePathname();
  const { user } = useAuthStore();

  if (!user) return null;

  const tier = user.tier || 'BRONZE';
  const nextTier = TIER_NEXT[tier];
  const progress = Math.min((user.rewardPoints / nextTier.threshold) * 100, 100);

  return (
    <aside
      className="hidden md:flex flex-col fixed left-0 top-[72px] bottom-0 w-[280px] z-20"
      style={{
        background: 'var(--bg-surface)',
        borderRight: '1px solid var(--border-subtle)',
        boxShadow: 'var(--shadow-xs)',
      }}
    >
      {/* User card */}
      <div className="p-6 border-b border-[var(--border-subtle)]">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-12 h-12 rounded-full border-2 border-[var(--brand-amber)] overflow-hidden flex-shrink-0">
            {user.avatarUrl ? (
              <img src={user.avatarUrl} alt={user.name} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center">
                <span className="text-white font-heading font-bold text-lg">{user.name[0]}</span>
              </div>
            )}
          </div>
          <div className="min-w-0">
            <p className="font-heading font-bold text-sm text-[var(--text-primary)] truncate">{user.name}</p>
            <p className="font-body text-xs text-[var(--text-muted)] truncate">{user.email}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 mb-3">
          <span className={`font-heading font-bold text-xs ${TIER_COLORS[tier]}`}>
            {tier === 'BRONZE' ? '🥉' : tier === 'SILVER' ? '🥈' : '🥇'} {tier} Member
          </span>
        </div>
        {tier !== 'GOLD' && (
          <div>
            <div className="flex justify-between items-center mb-1">
              <span className="font-mono text-[10px] text-[var(--text-muted)]">
                {user.rewardPoints} / {nextTier.threshold} pts to {nextTier.name}
              </span>
            </div>
            <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--bg-sunken)' }}>
              <div
                className="h-full rounded-full transition-all duration-700"
                style={{ width: `${progress}%`, background: 'var(--brand-teal)' }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
        <p className="font-body font-bold text-[10px] uppercase tracking-widest text-[var(--text-muted)] px-3 mb-3">
          Menu
        </p>
        {NAV_ITEMS.map(({ icon: Icon, label, href }) => {
          const isActive = pathname === href || (href !== '/feed' && pathname.startsWith(href));
          return (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl font-body font-medium text-sm transition-all duration-150 group
                ${isActive
                  ? 'bg-amber-50 dark:bg-amber-900/10 text-[var(--brand-amber)] border-l-[3px] border-[var(--brand-amber)]'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-sunken)] hover:text-[var(--text-primary)]'
                }`}
            >
              <Icon size={18} className={`flex-shrink-0 ${isActive ? 'text-[var(--brand-amber)]' : 'text-[var(--text-tertiary)] group-hover:text-[var(--text-primary)]'}`} />
              <span className={isActive ? 'translate-x-0.5' : ''}>{label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Premium upgrade card */}
      {user.plan === 'FREE' && (
        <div className="p-4">
          <div
            className="p-4 rounded-2xl"
            style={{ background: 'linear-gradient(135deg, #0F0F0E 0%, #1C1C1A 100%)', border: '1px solid rgba(245,158,11,0.25)', boxShadow: 'var(--shadow-sm)' }}
          >
            <div className="flex items-center gap-2 mb-2">
              <Crown size={16} className="text-[var(--brand-amber)]" />
              <span className="font-heading font-bold text-sm text-white">Go Premium</span>
            </div>
            <p className="font-body text-xs text-white/50 mb-3 leading-relaxed">
              Get priority offer alerts, exclusive deals & advanced features.
            </p>
            <button className="btn-primary w-full py-2 rounded-xl text-xs">
              Upgrade →
            </button>
          </div>
        </div>
      )}
    </aside>
  );
}
