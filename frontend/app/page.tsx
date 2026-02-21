'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { MapPin, Zap, Star, Shield, BarChart3, TrendingUp, ChevronRight, ArrowRight } from 'lucide-react';
import Navbar from '@/components/shared/Navbar';

const FEATURES = [
  { icon: MapPin,    title: '20km Geo Radar',           desc: 'Hyper-local offers from stores physically near you, updated in real-time.' },
  { icon: Zap,       title: 'AI Personalization',       desc: 'Hybrid recommendation engine learns your preferences and serves offers you\'ll actually use.' },
  { icon: Star,      title: 'Reward Points',            desc: 'Earn points on every claim. Redeem for coupons. Unlock Silver and Gold tiers.' },
  { icon: Shield,    title: 'Fraud-Protected QR',       desc: 'One-time cryptographic tokens. Every coupon unique. Double-redemption impossible.' },
  { icon: BarChart3, title: 'Store Analytics',          desc: 'Real-time views, claims, conversion rates, and revenue for every offer you publish.' },
  { icon: TrendingUp,'title': 'Live Offer Feed',        desc: 'Feed refreshes continuously. Trending, ending-soon, and discovery offers always fresh.' },
];

const STATS = [
  { value: '12,400+', label: 'Active Offers'  },
  { value: '3,200+',  label: 'Verified Stores' },
  { value: '₹40L+',   label: 'Saved by Users'  },
  { value: '40+',     label: 'Cities'           },
];

const PRICING = [
  {
    name: 'Free',
    price: '₹0',
    period: '/month',
    badge: null,
    features: ['3 active offers', 'Basic analytics', 'Email support', '5% commission rate'],
    excluded: ['Boost campaigns', 'Featured placement'],
    cta: 'Start Free',
    dark: false,
  },
  {
    name: 'Pro',
    price: '₹999',
    period: '/month',
    badge: 'Most Popular',
    features: ['Unlimited offers', 'Full analytics dashboard', 'Boost campaigns', 'Priority support', '4% commission rate'],
    excluded: ['Featured homepage placement'],
    cta: 'Start Pro',
    dark: false,
  },
  {
    name: 'Sponsored',
    price: '₹2,499',
    period: '/month',
    badge: 'Premium',
    features: ['Unlimited offers', 'Advanced analytics + export', 'Priority boost campaigns', 'Homepage featured placement', 'Dedicated support', '3% commission rate'],
    excluded: [],
    cta: 'Go Sponsored',
    dark: true,
  },
];

export default function LandingPage() {
  const [scrolled, setScrolled] = useState(false);
  const revealRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('revealed');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: '0px 0px -40px 0px' }
    );
    revealRefs.current.forEach((el) => el && observer.observe(el));
    return () => observer.disconnect();
  }, []);

  return (
    <div className="min-h-screen" style={{ background: 'var(--bg-base)' }}>
      <Navbar variant="transparent" />

      {/* ── HERO ───────────────────────────────── */}
      <section
        className="relative min-h-screen flex items-center overflow-hidden pt-18"
        style={{ background: 'linear-gradient(135deg, #0C0C0B 0%, #141412 50%, #0F0F0E 100%)' }}
      >
        {/* Background effects */}
        <div className="dot-grid absolute inset-0 opacity-50" />
        <div className="mesh-orb-amber -top-20 -right-20" style={{ top: '-5rem', right: '-5rem' }} />
        <div className="mesh-orb-teal" style={{ bottom: '-5rem', left: '-5rem' }} />
        <div className="mesh-orb-violet" style={{ top: '30%', left: '25%' }} />

        <div className="max-w-7xl mx-auto px-6 py-24 grid lg:grid-cols-2 gap-16 items-center relative z-10 w-full">
          {/* Left */}
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, ease: [0.16,1,0.3,1] }}
          >
            {/* Label chip */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 0.5 }}
              className="inline-flex items-center gap-2 glass-amber px-4 py-2 rounded-full mb-6"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--brand-amber)] animate-glow-pulse" />
              <span className="font-body font-semibold text-sm text-[var(--brand-amber)]">
                🌍 Now in 40+ cities across India
              </span>
            </motion.div>

            {/* Headline */}
            <h1 className="font-display leading-[1.05] mb-6">
              <motion.span
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3, duration: 0.6 }}
                className="block text-white"
                style={{ fontSize: 'clamp(52px, 7vw, 88px)' }}
              >
                Discover Deals
              </motion.span>
              <motion.span
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.45, duration: 0.6 }}
                className="block text-[var(--brand-amber)] italic"
                style={{ fontSize: 'clamp(52px, 7vw, 88px)' }}
              >
                Around You.
              </motion.span>
            </h1>

            {/* Subline */}
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.6, duration: 0.6 }}
              className="font-body font-light text-lg text-white/60 max-w-lg leading-relaxed mb-8"
            >
              Real-time offers from stores near you — curated by AI, personalized to your taste, within 20km of where you stand.
            </motion.p>

            {/* CTAs */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.75, duration: 0.5 }}
              className="flex flex-wrap gap-3 mb-10"
            >
              <Link href="/auth/register" className="btn-primary px-7 py-3.5 rounded-2xl text-base">
                Start Discovering <ArrowRight size={16} />
              </Link>
              <Link href="/auth/register?role=store" className="btn-ghost px-7 py-3.5 rounded-2xl text-base text-white/80">
                For Store Owners
              </Link>
            </motion.div>

            {/* Trust stats */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.9, duration: 0.5 }}
              className="flex flex-wrap items-center gap-x-4 gap-y-2"
            >
              {STATS.map((s, i) => (
                <span key={s.label} className="flex items-center gap-2">
                  <span className="font-heading font-bold text-white text-sm">{s.value}</span>
                  <span className="font-body text-white/40 text-xs">{s.label}</span>
                  {i < STATS.length - 1 && <span className="w-1 h-1 rounded-full bg-[var(--brand-amber)] opacity-60" />}
                </span>
              ))}
            </motion.div>
          </motion.div>

          {/* Right — phone mockup */}
          <motion.div
            initial={{ opacity: 0, x: 30, rotateY: -20 }}
            animate={{ opacity: 1, x: 0, rotateY: -12 }}
            transition={{ duration: 1, ease: [0.16,1,0.3,1], delay: 0.2 }}
            className="hidden lg:flex justify-center items-center"
            style={{ perspective: '1200px' }}
          >
            <div className="relative animate-float">
              {/* Phone frame */}
              <div
                className="w-64 bg-[#1C1C1A] rounded-[44px] overflow-hidden border-4 border-[#2A2A28]"
                style={{
                  boxShadow: '0 40px 100px rgba(0,0,0,0.70), 0 0 0 1px rgba(255,255,255,0.06)',
                  height: '520px',
                }}
              >
                {/* Phone screen - simulated feed */}
                <div className="bg-[#0C0C0B] h-full overflow-hidden pt-2">
                  <div className="px-3 py-2 flex items-center justify-between mb-2">
                    <span className="font-heading font-black text-sm text-[var(--brand-amber)]">GeoOffer</span>
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-glow-pulse" />
                  </div>
                  {/* Mini offer cards */}
                  {[
                    { title: '40% Off All Pizzas', store: 'Dominos Express', discount: '40%', cat: '🍕 Food', badge: 'TRENDING 🔥' },
                    { title: 'Buy 1 Get 1 Free Coffee', store: 'Brew & Co.', discount: 'B1G1', cat: '☕ Cafe', badge: null },
                    { title: '₹500 Off Electronics', store: 'TechWorld', discount: '₹500', cat: '📱 Tech', badge: '⏰ ENDING' },
                    { title: '30% Cashback on Spa', store: 'Serenity Spa', discount: '30%', cat: '💆 Wellness', badge: null },
                  ].map((item, i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 1 + i * 0.15, duration: 0.4 }}
                      className="mx-3 mb-2 bg-[#1C1C1A] rounded-xl overflow-hidden border border-white/5"
                    >
                      <div className="h-16 bg-gradient-to-r from-amber-900/30 to-amber-800/10 relative">
                        {item.badge && (
                          <span className="absolute top-1 left-1.5 text-[8px] font-bold bg-amber-500 text-black px-1.5 py-0.5 rounded-full">
                            {item.badge}
                          </span>
                        )}
                        <span className="absolute bottom-1 right-1.5 text-[8px] font-bold text-[var(--brand-amber)]">
                          {item.discount} OFF
                        </span>
                      </div>
                      <div className="px-2 py-1.5">
                        <div className="text-amber-500/70 text-[7px] font-bold uppercase tracking-wider mb-0.5">{item.cat}</div>
                        <div className="text-white text-[9px] font-semibold truncate">{item.title}</div>
                        <div className="text-white/40 text-[8px]">{item.store}</div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>

              {/* Floating badges */}
              <motion.div
                animate={{ y: [-4, 4, -4] }}
                transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
                className="absolute -left-12 top-12 glass-dark px-3 py-2 rounded-xl border border-teal-500/20"
              >
                <div className="flex items-center gap-1.5">
                  <Star size={10} className="fill-teal-400 text-teal-400" />
                  <span className="font-mono text-white text-[10px] font-bold">+24 pts earned!</span>
                </div>
              </motion.div>
              <motion.div
                animate={{ y: [4, -4, 4] }}
                transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
                className="absolute -right-14 bottom-20 glass-dark px-3 py-2 rounded-xl border border-rose-500/20"
              >
                <div className="flex items-center gap-1.5">
                  <TrendingUp size={10} className="text-rose-400" />
                  <span className="font-mono text-white text-[10px]">48 claimed today</span>
                </div>
              </motion.div>
              <motion.div
                animate={{ y: [-6, 6, -6] }}
                transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
                className="absolute -right-10 top-10 glass-amber px-2.5 py-1.5 rounded-full"
              >
                <span className="font-mono text-[var(--brand-amber)] text-[10px] font-bold">📍 1.2 km</span>
              </motion.div>
            </div>
          </motion.div>
        </div>

        {/* Scroll indicator */}
        <motion.div
          animate={{ y: [0, 8, 0] }}
          transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 opacity-40"
        >
          <span className="font-body text-white text-xs">Scroll to explore</span>
          <div className="w-5 h-8 rounded-full border border-white/30 flex items-start justify-center pt-1.5">
            <div className="w-1 h-2 rounded-full bg-white animate-bounce" />
          </div>
        </motion.div>
      </section>

      {/* ── SOCIAL PROOF MARQUEE ──────────────── */}
      <section className="py-6 overflow-hidden" style={{ background: 'var(--bg-secondary, var(--bg-sunken))' }}>
        <div className="flex gap-12 animate-[marquee_40s_linear_infinite] whitespace-nowrap">
          {['Swiggy', 'Zomato', 'BigBasket', 'Dominos', 'KFC', 'HDFC Bank', 'Airtel', 'Nykaa', 'Myntra', 'Croma', 'Lifestyle', 'Decathlon',
            'Swiggy', 'Zomato', 'BigBasket', 'Dominos', 'KFC', 'HDFC Bank', 'Airtel', 'Nykaa'].map((name, i) => (
            <span key={i} className="font-heading font-bold text-sm text-[var(--text-muted)] opacity-60 flex-shrink-0">{name}</span>
          ))}
        </div>
      </section>

      {/* ── FEATURES ─────────────────────────── */}
      <section className="py-24 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16" ref={(el) => { revealRefs.current[0] = el; }} className="text-center mb-16 reveal">
            <span className="font-body font-semibold text-sm text-[var(--brand-amber)] uppercase tracking-widest mb-3 block">
              Why GeoOffer
            </span>
            <h2 className="font-display font-bold text-4xl md:text-5xl text-[var(--text-primary)] leading-tight">
              Built for how you<br />
              <em className="text-[var(--brand-amber)]">actually</em> shop
            </h2>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {FEATURES.map((f, i) => (
              <motion.div
                key={f.title}
                ref={(el) => { revealRefs.current[i + 1] = el; }}
                className="card reveal p-6 rounded-2xl group"
                style={{ transitionDelay: `${i * 80}ms` }}
                whileHover={{ y: -4 }}
                transition={{ duration: 0.25 }}
              >
                <div className="w-12 h-12 rounded-2xl bg-amber-100 dark:bg-amber-900/20 flex items-center justify-center mb-4 group-hover:rotate-6 transition-transform duration-300">
                  <f.icon size={22} className="text-[var(--brand-amber)]" />
                </div>
                <h3 className="font-heading font-bold text-lg text-[var(--text-primary)] mb-2">{f.title}</h3>
                <p className="font-body text-sm text-[var(--text-secondary)] leading-relaxed">{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── HOW IT WORKS ─────────────────────── */}
      <section className="py-24 px-6" style={{ background: 'var(--bg-sunken)' }}>
        <div className="max-w-5xl mx-auto text-center">
          <h2 className="font-display font-bold text-4xl text-[var(--text-primary)] mb-4">
            Three steps to your next deal
          </h2>
          <p className="font-body text-[var(--text-secondary)] mb-16 max-w-lg mx-auto">
            From download to discount in under 2 minutes.
          </p>
          <div className="relative grid md:grid-cols-3 gap-8">
            <div className="hidden md:block absolute top-10 left-1/4 right-1/4 h-px border-t-2 border-dashed border-[var(--border-medium)]" />
            {[
              { step: '01', title: 'Set Your Location', desc: 'Allow location access or enter your city. Set your preferred radius from 5–20km.' },
              { step: '02', title: 'Browse Your Feed', desc: 'AI surfaces the best offers from nearby stores, personalized to your taste.' },
              { step: '03', title: 'Claim & Redeem', desc: 'Tap Claim to get a QR coupon. Show it at the store to unlock your discount.' },
            ].map((s, i) => (
              <motion.div
                key={s.step}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.15, duration: 0.5 }}
                className="flex flex-col items-center text-center"
              >
                <div className="w-16 h-16 rounded-full bg-[var(--brand-amber)] text-white font-heading font-black text-xl flex items-center justify-center mb-5 shadow-amber relative z-10">
                  {s.step}
                </div>
                <h3 className="font-heading font-bold text-lg text-[var(--text-primary)] mb-2">{s.title}</h3>
                <p className="font-body text-sm text-[var(--text-secondary)] leading-relaxed">{s.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── PRICING ──────────────────────────── */}
      <section className="py-24 px-6">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="font-display font-bold text-4xl text-[var(--text-primary)] mb-3">
              Simple pricing for stores
            </h2>
            <p className="font-body text-[var(--text-secondary)]">Start free, upgrade when you grow.</p>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {PRICING.map((plan, i) => (
              <motion.div
                key={plan.name}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className={`relative rounded-3xl p-8 ${plan.dark ? 'text-white' : 'card'} ${plan.badge === 'Most Popular' ? 'border-2 border-[var(--brand-amber)]' : ''}`}
                style={plan.dark ? { background: 'linear-gradient(135deg, #0F0F0E 0%, #1A1A18 100%)', border: '1px solid rgba(245,158,11,0.25)' } : {}}
              >
                {plan.badge && (
                  <div className="absolute -top-3.5 left-1/2 -translate-x-1/2">
                    <span className={`font-heading font-bold text-xs px-4 py-1.5 rounded-full ${plan.badge === 'Most Popular' ? 'btn-primary' : 'bg-[var(--brand-gold)] text-black'}`}>
                      {plan.badge}
                    </span>
                  </div>
                )}
                <p className="font-heading font-bold text-lg mb-2" style={{ color: plan.dark ? 'white' : 'var(--text-primary)' }}>{plan.name}</p>
                <div className="flex items-end gap-1 mb-6">
                  <span className="font-display font-black text-4xl" style={{ color: 'var(--brand-amber)' }}>{plan.price}</span>
                  <span className="font-body text-sm pb-1" style={{ color: plan.dark ? 'rgba(255,255,255,0.50)' : 'var(--text-muted)' }}>{plan.period}</span>
                </div>
                <ul className="space-y-2.5 mb-8">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-center gap-2.5 font-body text-sm" style={{ color: plan.dark ? 'rgba(255,255,255,0.80)' : 'var(--text-secondary)' }}>
                      <span className="text-[var(--brand-teal)] font-bold text-base leading-none">✓</span> {f}
                    </li>
                  ))}
                  {plan.excluded.map((f) => (
                    <li key={f} className="flex items-center gap-2.5 font-body text-sm opacity-40" style={{ color: plan.dark ? 'rgba(255,255,255,0.50)' : 'var(--text-muted)' }}>
                      <span className="font-bold text-base leading-none">—</span> {f}
                    </li>
                  ))}
                </ul>
                <Link href="/auth/register?role=store" className={`btn-primary w-full py-3 rounded-xl text-sm block text-center ${!plan.dark && plan.name === 'Free' ? 'opacity-80' : ''}`}>
                  {plan.cta} →
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA FOOTER ───────────────────────── */}
      <section
        className="py-24 px-6 text-center"
        style={{ background: 'linear-gradient(135deg, #0C0C0B 0%, #141412 100%)' }}
      >
        <div className="mesh-orb-amber" style={{ top: '0', right: '20%', opacity: 0.5 }} />
        <div className="max-w-2xl mx-auto relative z-10">
          <h2 className="font-display font-bold text-5xl text-white mb-4">
            Your neighborhood's<br />
            <em className="text-[var(--brand-amber)]">best deals</em> await.
          </h2>
          <p className="font-body text-white/50 mb-8 text-lg">
            Join 50,000+ users discovering personalized local offers every day.
          </p>
          <Link href="/auth/register" className="btn-primary px-10 py-4 rounded-2xl text-base">
            Get Started — It's Free <ArrowRight size={18} />
          </Link>
        </div>
      </section>

      {/* ── FOOTER ───────────────────────────── */}
      <footer className="py-8 px-6 border-t border-[var(--border-subtle)]">
        <div className="max-w-6xl mx-auto flex flex-wrap justify-between items-center gap-4">
          <span className="font-heading font-black text-lg text-[var(--brand-amber)]">GeoOffer</span>
          <p className="font-body text-xs text-[var(--text-muted)]">© 2026 GeoOffer. All rights reserved.</p>
          <div className="flex gap-6">
            {['Privacy', 'Terms', 'Contact'].map((l) => (
              <Link key={l} href="#" className="font-body text-xs text-[var(--text-muted)] hover:text-[var(--brand-amber)] transition-colors">{l}</Link>
            ))}
          </div>
        </div>
      </footer>

      <style jsx global>{`
        @keyframes marquee {
          from { transform: translateX(0); }
          to { transform: translateX(-50%); }
        }
      `}</style>
    </div>
  );
}
