'use client';

import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { feedApi } from '@/lib/api';
import { useAuthStore } from '@/lib/store';
import Navbar from '@/components/shared/Navbar';
import Sidebar from '@/components/shared/Sidebar';
import OfferCard from '@/components/feed/OfferCard';
import { SlidersHorizontal, ChevronRight, Flame, Sparkles, MapPin, Star } from 'lucide-react';
import { useRouter } from 'next/navigation';

const FILTERS = ['All', 'Ending Soon 🔥', 'Near Me 📍', 'Top Rated ⭐', 'New ✨'];

const SkeletonCard = () => (
  <div className="card rounded-2xl overflow-hidden">
    <div className="skeleton" style={{ aspectRatio: '16/9' }} />
    <div className="p-5 space-y-3">
      <div className="skeleton h-3 w-20 rounded-full" />
      <div className="skeleton h-5 w-4/5 rounded-lg" />
      <div className="skeleton h-4 w-3/4 rounded-lg" />
      <div className="skeleton h-8 w-full rounded-xl mt-4" />
    </div>
  </div>
);

export default function FeedPage() {
  const { user, isAuthenticated } = useAuthStore();
  const router = useRouter();
  const [activeFilter, setActiveFilter] = useState('All');
  const [page, setPage] = useState(0);

  useEffect(() => {
    if (!isAuthenticated) router.push('/auth/login');
  }, [isAuthenticated]);

  const { data: feedData, isLoading: feedLoading, refetch: refetchFeed } = useQuery({
    queryKey: ['feed', page, activeFilter],
    queryFn: () => feedApi.getFeed({ page, limit: 20 }),
    select: (d) => d.data,
    enabled: isAuthenticated,
  });

  const { data: trendingData } = useQuery({
    queryKey: ['trending'],
    queryFn: () => feedApi.getTrending(),
    select: (d) => d.data,
    enabled: isAuthenticated,
  });

  const { data: sponsoredData } = useQuery({
    queryKey: ['sponsored'],
    queryFn: () => feedApi.getSponsored(),
    select: (d) => d.data,
    enabled: isAuthenticated,
  });

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  };

  const categories = ['Food & Dining', 'Fashion', 'Electronics', 'Beauty', 'Fitness', 'Travel', 'Home & Decor', 'Grocery'];
  const catGradients = [
    'from-orange-500 to-red-600', 'from-pink-500 to-purple-600', 'from-blue-500 to-cyan-600',
    'from-purple-500 to-pink-600', 'from-green-500 to-teal-600', 'from-yellow-500 to-orange-600',
    'from-teal-500 to-blue-600', 'from-emerald-500 to-green-600',
  ];

  return (
    <div className="min-h-screen" style={{ background: 'var(--bg-base)' }}>
      <Navbar />
      <div className="flex pt-[72px]">
        <Sidebar />
        {/* Main Content */}
        <main className="flex-1 min-w-0 ml-0 md:ml-[280px]">
          <div className="max-w-[860px] mx-auto px-4 md:px-6 py-6">

            {/* ── Contextual header ─────────── */}
            <div className="sticky top-[72px] z-30 -mx-4 md:-mx-6 px-4 md:px-6 py-3 mb-6"
              style={{ background: 'var(--glass-medium)', backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)', borderBottom: '1px solid var(--glass-border)' }}
            >
              <div className="flex items-center justify-between gap-4">
                <p className="font-heading font-bold text-base text-[var(--text-primary)] flex-shrink-0">
                  {greeting()}, {user?.name?.split(' ')[0] || 'there'} 👋
                </p>
                <div className="flex items-center gap-2 overflow-x-auto scrollbar-none flex-1 justify-center">
                  {FILTERS.map((f) => (
                    <button
                      key={f}
                      onClick={() => setActiveFilter(f)}
                      className={`flex-shrink-0 px-4 py-1.5 rounded-full font-body font-medium text-sm transition-all duration-200 ${
                        activeFilter === f
                          ? 'bg-[var(--brand-amber)] text-white shadow-amber'
                          : 'glass hover:border-amber-500/30 text-[var(--text-secondary)]'
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
                <button className="btn-ghost px-3 py-1.5 rounded-xl text-sm flex-shrink-0 gap-1.5">
                  <SlidersHorizontal size={14} /> Filter
                </button>
              </div>
            </div>

            {/* ── Sponsored Carousel ────────── */}
            {sponsoredData?.offers?.length > 0 && (
              <div className="mb-8 rounded-2xl overflow-hidden relative" style={{ height: '200px' }}>
                <img
                  src={`https://source.unsplash.com/900x400/?shopping,sale`}
                  alt="Sponsored"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-black/75 to-transparent" />
                <div className="absolute top-4 right-4">
                  <span className="badge-sponsored">✦ SPONSORED</span>
                </div>
                <div className="absolute inset-0 flex items-center pl-6">
                  <div>
                    <p className="text-white/60 font-body text-sm mb-1">{sponsoredData.offers[0]?.storeName}</p>
                    <h3 className="font-display font-bold text-2xl text-white mb-2 max-w-xs leading-tight">
                      {sponsoredData.offers[0]?.title}
                    </h3>
                    <span className="font-display italic font-bold text-3xl text-[var(--brand-amber)]">
                      {sponsoredData.offers[0]?.discountValue}% OFF
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* ── Trending Nearby ───────────── */}
            <section className="mb-8">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="font-heading font-extrabold text-xl text-[var(--text-primary)] flex items-center gap-2">
                    <Flame size={18} className="text-[var(--brand-rose)]" /> Near You Right Now
                  </h2>
                  <p className="font-body text-xs text-[var(--text-muted)] mt-0.5">Updated 2 mins ago</p>
                </div>
                <button className="font-body font-semibold text-sm text-[var(--brand-amber)] flex items-center gap-1 hover:gap-2 transition-all">
                  See all <ChevronRight size={14} />
                </button>
              </div>
              <div className="flex gap-4 overflow-x-auto pb-2" style={{ scrollSnapType: 'x mandatory', scrollbarWidth: 'none' }}>
                {trendingData?.offers?.map((offer: any) => (
                  <div key={offer.id} style={{ scrollSnapAlign: 'start' }}>
                    <OfferCard offer={offer} variant="mini" onClaimed={refetchFeed} />
                  </div>
                ))}
                {!trendingData?.offers?.length && Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="w-52 flex-shrink-0">
                    <div className="card rounded-2xl overflow-hidden">
                      <div className="skeleton h-28 w-full" />
                      <div className="p-3.5 space-y-2">
                        <div className="skeleton h-3 w-16 rounded" />
                        <div className="skeleton h-4 w-full rounded" />
                        <div className="skeleton h-8 w-full rounded-xl" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* ── Personalized Feed ─────────── */}
            <section className="mb-8">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-heading font-extrabold text-xl text-[var(--text-primary)] flex items-center gap-2">
                  <Sparkles size={18} className="text-[var(--brand-violet)]" /> Picked For You
                </h2>
              </div>
              <div className="grid md:grid-cols-2 gap-5">
                {feedLoading
                  ? Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)
                  : feedData?.offers?.map((offer: any, i: number) => (
                    <motion.div
                      key={offer.id}
                      initial={{ opacity: 0, y: 16 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.05, duration: 0.35 }}
                    >
                      <OfferCard offer={offer} onClaimed={refetchFeed} />
                    </motion.div>
                  ))}
              </div>
              {feedData?.hasMore && (
                <button
                  onClick={() => setPage((p) => p + 1)}
                  className="btn-ghost w-full py-3 rounded-2xl mt-6 text-sm"
                >
                  Load more offers
                </button>
              )}
              {!feedLoading && !feedData?.offers?.length && (
                <div className="text-center py-16">
                  <div className="text-5xl mb-4">🏪</div>
                  <h3 className="font-heading font-bold text-xl text-[var(--text-primary)] mb-2">No offers found nearby</h3>
                  <p className="font-body text-[var(--text-secondary)]">Try expanding your radius or check back later</p>
                </div>
              )}
            </section>

            {/* ── Category Explore ──────────── */}
            <section>
              <h2 className="font-heading font-extrabold text-xl text-[var(--text-primary)] mb-4">
                Explore by Category
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {categories.map((cat, i) => (
                  <motion.div
                    key={cat}
                    whileHover={{ scale: 1.04, brightness: 1.1 }}
                    transition={{ duration: 0.2 }}
                    className={`h-24 rounded-2xl bg-gradient-to-br ${catGradients[i]} flex flex-col items-center justify-center cursor-pointer relative overflow-hidden group`}
                  >
                    <div className="absolute inset-0 bg-black/20 group-hover:bg-black/10 transition-colors" />
                    <div className="relative z-10 text-center">
                      <p className="text-white font-heading font-bold text-sm">{cat}</p>
                    </div>
                  </motion.div>
                ))}
              </div>
            </section>
          </div>
        </main>
      </div>
    </div>
  );
}
