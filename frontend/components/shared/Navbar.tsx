'use client';

import { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import { useTheme } from 'next-themes';
import { useAuthStore } from '@/lib/store';
import { authApi } from '@/lib/api';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Bell, Sun, Moon, MapPin, ChevronDown, Star, LogOut, User, Settings, Ticket } from 'lucide-react';
import toast from 'react-hot-toast';
import { useRouter } from 'next/navigation';

interface NavbarProps {
  variant?: 'transparent' | 'default';
}

export default function Navbar({ variant = 'default' }: NavbarProps) {
  const { theme, setTheme } = useTheme();
  const { user, isAuthenticated, logout } = useAuthStore();
  const router = useRouter();
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [mounted, setMounted] = useState(false);
  const lastScrollY = useRef(0);

  useEffect(() => { setMounted(true); }, []);

  useEffect(() => {
    const handleScroll = () => {
      const currentY = window.scrollY;
      setScrolled(currentY > 40);
      if (currentY > 80) {
        setHidden(currentY > lastScrollY.current + 4);
      } else {
        setHidden(false);
      }
      lastScrollY.current = currentY;
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleLogout = async () => {
    try {
      await authApi.logout();
    } catch (_) {}
    logout();
    router.push('/');
    toast.success('Logged out successfully');
  };

  const isTransparent = variant === 'transparent' && !scrolled;

  return (
    <motion.nav
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-400`}
      style={{
        height: '72px',
        background: isTransparent ? 'transparent' : 'var(--glass-heavy)',
        backdropFilter: isTransparent ? 'none' : `blur(24px) saturate(200%)`,
        WebkitBackdropFilter: isTransparent ? 'none' : `blur(24px) saturate(200%)`,
        borderBottom: isTransparent ? '1px solid transparent' : '1px solid var(--glass-border)',
        boxShadow: isTransparent ? 'none' : '0 1px 0 var(--border-subtle)',
      }}
      animate={{ y: hidden ? '-100%' : '0%' }}
      transition={{ duration: hidden ? 0.38 : 0.25, ease: hidden ? [0.4,0,0.2,1] : [0.34,1.56,0.64,1] }}
    >
      <div className="max-w-7xl mx-auto px-6 h-full flex items-center justify-between gap-6">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2 flex-shrink-0">
          <span className={`font-heading font-black text-xl tracking-tight ${isTransparent ? 'text-white' : 'text-[var(--text-primary)]'}`}>
            GeoOffer
          </span>
          <span className="w-2 h-2 rounded-full bg-[var(--brand-amber)] animate-glow-pulse" />
        </Link>

        {/* Search (only in app mode) */}
        {isAuthenticated && (
          <div className="flex-1 max-w-md">
            <div
              className="input-field flex items-center gap-3 px-4 cursor-pointer h-10 rounded-full"
              onClick={() => router.push('/feed?search=true')}
            >
              <Search size={16} className="text-[var(--text-muted)] flex-shrink-0" />
              <span className="text-[var(--text-placeholder)] text-sm italic font-body">
                Search offers, stores, categories...
              </span>
            </div>
          </div>
        )}

        {/* Desktop Nav Links (landing only) */}
        {!isAuthenticated && (
          <nav className="hidden md:flex items-center gap-8">
            {['Discover', 'For Stores', 'Pricing', 'About'].map((item) => (
              <Link
                key={item}
                href={`/${item.toLowerCase().replace(' ', '-')}`}
                className={`font-body font-medium text-[15px] transition-colors hover:text-[var(--brand-amber)]
                  ${isTransparent ? 'text-white/80 hover:text-white' : 'text-[var(--text-secondary)]'}`}
              >
                {item}
              </Link>
            ))}
          </nav>
        )}

        {/* Right Actions */}
        <div className="flex items-center gap-3 flex-shrink-0">
          {/* Theme Toggle */}
          {mounted && (
            <button
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="w-9 h-9 rounded-full glass flex items-center justify-center hover:scale-110 transition-transform duration-150"
              aria-label="Toggle theme"
            >
              <AnimatePresence mode="wait">
                {theme === 'dark' ? (
                  <motion.div key="sun" initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }} transition={{ duration: 0.2 }}>
                    <Sun size={16} className="text-[var(--brand-amber)]" />
                  </motion.div>
                ) : (
                  <motion.div key="moon" initial={{ rotate: 90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: -90, opacity: 0 }} transition={{ duration: 0.2 }}>
                    <Moon size={16} className="text-[var(--text-secondary)]" />
                  </motion.div>
                )}
              </AnimatePresence>
            </button>
          )}

          {isAuthenticated && user ? (
            <>
              {/* Location pill */}
              <div className="hidden sm:flex items-center gap-1 glass px-3 py-1.5 rounded-full cursor-pointer hover:border-amber-500/30 transition-colors">
                <MapPin size={12} className="text-[var(--brand-amber)]" />
                <span className="text-[var(--text-secondary)] font-body text-xs font-medium">
                  {user.radiusPref || 20}km radius
                </span>
              </div>

              {/* Notifications */}
              <button className="relative w-9 h-9 rounded-full glass flex items-center justify-center hover:animate-[shake_0.4s_ease]">
                <Bell size={16} className="text-[var(--text-secondary)]" />
                <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-[var(--brand-amber)] text-white text-[9px] font-bold font-mono flex items-center justify-center">
                  3
                </span>
              </button>

              {/* Rewards */}
              <div className="hidden sm:flex items-center gap-1 px-3 py-1.5 rounded-full border border-[var(--brand-teal)]/30 cursor-pointer hover:border-[var(--brand-teal)]/60 transition-colors">
                <Star size={12} className="text-[var(--brand-teal)] fill-[var(--brand-teal)]" />
                <span className="text-[var(--brand-teal)] font-mono text-xs font-semibold">
                  {user.rewardPoints.toLocaleString()} pts
                </span>
              </div>

              {/* Avatar + Menu */}
              <div className="relative">
                <button
                  onClick={() => setShowUserMenu(!showUserMenu)}
                  className="flex items-center gap-2 cursor-pointer"
                >
                  <div className="w-9 h-9 rounded-full overflow-hidden border-2 border-[var(--brand-amber)] hover:border-amber-400 transition-colors">
                    {user.avatarUrl ? (
                      <img src={user.avatarUrl} alt={user.name} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center">
                        <span className="text-white font-heading font-bold text-sm">{user.name[0]}</span>
                      </div>
                    )}
                  </div>
                  <ChevronDown
                    size={14}
                    className={`text-[var(--text-muted)] transition-transform duration-200 ${showUserMenu ? 'rotate-180' : ''}`}
                  />
                </button>

                <AnimatePresence>
                  {showUserMenu && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.95, y: -4 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95, y: -4 }}
                      transition={{ duration: 0.15, ease: [0.34,1.56,0.64,1] }}
                      className="absolute right-0 top-full mt-2 w-52 glass-heavy rounded-xl overflow-hidden shadow-lg z-50"
                      style={{ boxShadow: 'var(--shadow-lg)' }}
                    >
                      <div className="px-4 py-3 border-b border-[var(--border-subtle)]">
                        <p className="font-heading font-semibold text-sm text-[var(--text-primary)]">{user.name}</p>
                        <p className="font-body text-xs text-[var(--text-muted)]">{user.email}</p>
                      </div>
                      {[
                        { icon: User, label: 'Profile', href: '/profile' },
                        { icon: Ticket, label: 'My Coupons', href: '/coupons' },
                        { icon: Star, label: 'Rewards', href: '/rewards' },
                        ...(user.role === 'STORE_ADMIN' ? [{ icon: Settings, label: 'Store Dashboard', href: '/store/dashboard' }] : []),
                        ...(user.role === 'SUPER_ADMIN' ? [{ icon: Settings, label: 'Admin Panel', href: '/admin/panel' }] : []),
                        { icon: Settings, label: 'Settings', href: '/settings' },
                      ].map(({ icon: Icon, label, href }) => (
                        <Link
                          key={label}
                          href={href}
                          onClick={() => setShowUserMenu(false)}
                          className="flex items-center gap-3 px-4 py-2.5 text-sm font-body font-medium text-[var(--text-secondary)] hover:text-[var(--brand-amber)] hover:bg-amber-500/5 transition-colors"
                        >
                          <Icon size={15} />
                          {label}
                        </Link>
                      ))}
                      <button
                        onClick={handleLogout}
                        className="flex items-center gap-3 px-4 py-2.5 text-sm font-body font-medium text-[var(--brand-rose)] hover:bg-rose-500/5 transition-colors w-full text-left border-t border-[var(--border-subtle)]"
                      >
                        <LogOut size={15} />
                        Sign Out
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </>
          ) : (
            <>
              <Link
                href="/auth/login"
                className={`btn-ghost px-5 py-2.5 rounded-xl text-sm ${isTransparent ? 'border-white/20 text-white' : ''}`}
              >
                Sign In
              </Link>
              <Link
                href="/auth/register"
                className="btn-primary px-5 py-2.5 rounded-xl text-sm"
              >
                Get Started →
              </Link>
            </>
          )}
        </div>
      </div>
    </motion.nav>
  );
}
