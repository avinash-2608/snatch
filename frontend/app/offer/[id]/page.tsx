'use client';

import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { offerApi } from '@/lib/api';
import Navbar from '@/components/shared/Navbar';
import { MapPin, Star, Clock, Users, ChevronLeft, Share2, Heart, Zap, Shield, Tag } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { couponApi } from '@/lib/api';
import { useAuthStore } from '@/lib/store';
import toast from 'react-hot-toast';
import { useRouter } from 'next/navigation';

const OFFER_TYPE_DISPLAY: Record<string, string> = {
  PERCENT_DISCOUNT: '% OFF',
  FLAT_DISCOUNT: '₹ OFF',
  BOGO: 'B1G1 FREE',
  CASHBACK: '% CASHBACK',
};

export default function OfferDetailPage({ params }: { params: { id: string } }) {
  const { isAuthenticated } = useAuthStore();
  const router = useRouter();
  const [claiming, setClaiming] = useState(false);
  const [claimed, setClaimed] = useState(false);
  const [saved, setSaved] = useState(false);

  const { data: offer, isLoading } = useQuery({
    queryKey: ['offer', params.id],
    queryFn: () => offerApi.getOffer(params.id),
    select: (d) => d.data.offer,
  });

  const handleClaim = async () => {
    if (!isAuthenticated) { router.push('/auth/login'); return; }
    if (claiming || claimed) return;
    setClaiming(true);
    try {
      const { data } = await couponApi.claim(params.id);
      setClaimed(true);
      toast.success('🎉 Coupon claimed! Redirecting...');
      setTimeout(() => router.push(`/coupon/${data.coupon.id}`), 1000);
    } catch (err: any) {
      toast.error(err?.response?.data?.error || 'Could not claim offer');
    } finally {
      setClaiming(false);
    }
  };

  const urgencyHours = offer ? (new Date(offer.validUntil).getTime() - Date.now()) / (1000 * 60 * 60) : null;
  const isEndingSoon = urgencyHours !== null && urgencyHours < 24 && urgencyHours > 0;
  const percentFilled = offer ? Math.min(Math.round((offer.redemptionsCount / offer.maxRedemptions) * 100), 100) : 0;

  if (isLoading) {
    return (
      <div className="min-h-screen" style={{ background: 'var(--bg-base)' }}>
        <Navbar />
        <div className="max-w-2xl mx-auto px-4 pt-24">
          <div className="skeleton h-80 rounded-3xl mb-6" />
          <div className="space-y-3">
            <div className="skeleton h-8 w-3/4 rounded-xl" />
            <div className="skeleton h-5 w-1/2 rounded-xl" />
            <div className="skeleton h-14 w-full rounded-2xl mt-6" />
          </div>
        </div>
      </div>
    );
  }

  if (!offer) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--bg-base)' }}>
        <div className="text-center">
          <p className="text-5xl mb-4">🔍</p>
          <h2 className="font-heading font-bold text-xl text-[var(--text-primary)]">Offer not found</h2>
          <Link href="/feed" className="btn-primary px-5 py-2.5 rounded-xl text-sm mt-4 inline-block">← Back to Feed</Link>
        </div>
      </div>
    );
  }

  const discountDisplay = offer.offerType === 'PERCENT_DISCOUNT'
    ? `${offer.discountValue}%`
    : offer.offerType === 'FLAT_DISCOUNT'
    ? `₹${offer.discountValue}`
    : offer.offerType === 'BOGO'
    ? 'B1G1'
    : `${offer.discountValue}%`;

  return (
    <div className="min-h-screen pb-28" style={{ background: 'var(--bg-base)' }}>
      <Navbar />

      {/* Hero Image */}
      <div className="relative" style={{ height: '380px' }}>
        <img
          src={offer.imageUrl || `https://source.unsplash.com/1200x600/?${offer.store?.category || 'shopping'}`}
          alt={offer.title}
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-transparent to-black/60" />

        {/* Top actions */}
        <div className="absolute top-[88px] left-0 right-0 flex items-center justify-between px-4">
          <Link href="/feed"
            className="glass-dark px-3 py-2 rounded-full flex items-center gap-2 font-body font-semibold text-sm text-white">
            <ChevronLeft size={16} /> Back
          </Link>
          <div className="flex gap-2">
            <button onClick={() => setSaved(!saved)}
              className="w-10 h-10 glass-dark rounded-full flex items-center justify-center">
              <Heart size={16} className={saved ? 'fill-rose-500 text-rose-500' : 'text-white'} />
            </button>
            <button className="w-10 h-10 glass-dark rounded-full flex items-center justify-center">
              <Share2 size={16} className="text-white" />
            </button>
          </div>
        </div>

        {/* Discount badge on hero */}
        <div className="absolute bottom-6 left-5">
          <div className="glass-dark px-5 py-3 rounded-2xl inline-block">
            <span className="font-display font-black text-4xl text-[var(--brand-amber)]">
              {discountDisplay}
            </span>
            <span className="font-heading font-bold text-xl text-white ml-2">
              {OFFER_TYPE_DISPLAY[offer.offerType] || 'OFF'}
            </span>
          </div>
        </div>

        {isEndingSoon && (
          <div className="absolute bottom-6 right-5">
            <span className="badge-ending-soon flex items-center gap-1">
              <Clock size={10} /> ENDING SOON
            </span>
          </div>
        )}
      </div>

      {/* Store info strip — overlaps hero */}
      <div className="max-w-2xl mx-auto px-4">
        <div className="card rounded-2xl p-4 flex items-center gap-4 -mt-8 relative z-10 mb-6">
          <div className="w-14 h-14 rounded-xl overflow-hidden flex-shrink-0 border-2 border-[var(--border-subtle)]">
            {offer.store?.logoUrl ? (
              <img src={offer.store.logoUrl} alt={offer.store.name} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center"
                style={{ background: 'linear-gradient(135deg, #FEF3C7, #FDE68A)' }}>
                <span className="font-heading font-black text-xl text-[var(--brand-amber)]">
                  {offer.store?.name?.[0]}
                </span>
              </div>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-heading font-bold text-base text-[var(--text-primary)]">{offer.store?.name}</p>
            <p className="font-body text-xs text-[var(--text-muted)] flex items-center gap-1 mt-0.5">
              <MapPin size={10} /> {offer.store?.address}
            </p>
          </div>
          <div className="flex items-center gap-1 flex-shrink-0">
            <Star size={14} className="fill-amber-400 text-amber-400" />
            <span className="font-mono font-bold text-sm text-[var(--text-primary)]">
              {offer.store?.ratingAvg?.toFixed(1) || '4.5'}
            </span>
          </div>
        </div>

        {/* Offer Content */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <div className="mb-2">
            <span className="font-body font-semibold text-xs text-[var(--brand-amber)] uppercase tracking-widest bg-amber-100 dark:bg-amber-900/20 px-2.5 py-1 rounded-full">
              {offer.store?.category}
            </span>
          </div>
          <h1 className="font-display font-bold text-3xl text-[var(--text-primary)] leading-tight mt-3 mb-3">
            {offer.title}
          </h1>

          {offer.description && (
            <p className="font-body text-base text-[var(--text-secondary)] leading-relaxed mb-6">
              {offer.description}
            </p>
          )}

          {/* Stats row */}
          <div className="flex flex-wrap gap-3 mb-6">
            {[
              { icon: Users, label: `${offer.maxRedemptions - offer.redemptionsCount} left`, color: 'var(--brand-amber)' },
              { icon: Clock, label: `Valid till ${new Date(offer.validUntil).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}`, color: 'var(--text-muted)' },
              ...(offer.minPurchase > 0 ? [{ icon: Tag, label: `Min ₹${offer.minPurchase}`, color: 'var(--text-muted)' }] : []),
              { icon: Zap, label: `+${offer.rewardPoints || 10} pts`, color: 'var(--brand-teal)' },
            ].map((item, i) => (
              <div key={i} className="flex items-center gap-1.5 glass px-3 py-2 rounded-full">
                <item.icon size={12} style={{ color: item.color }} />
                <span className="font-body text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                  {item.label}
                </span>
              </div>
            ))}
          </div>

          {/* Progress bar */}
          {percentFilled > 30 && (
            <div className="mb-6">
              <div className="flex items-center justify-between mb-2">
                <span className="font-body text-sm font-semibold text-[var(--text-secondary)]">Claimed so far</span>
                <span className="font-mono text-sm font-bold"
                  style={{ color: percentFilled > 80 ? 'var(--brand-rose)' : 'var(--brand-amber)' }}>
                  {percentFilled}%
                </span>
              </div>
              <div className="h-2 rounded-full overflow-hidden" style={{ background: 'var(--bg-sunken)' }}>
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${percentFilled}%` }}
                  transition={{ duration: 1, ease: 'easeOut', delay: 0.3 }}
                  className="h-full rounded-full"
                  style={{ background: percentFilled > 80 ? 'var(--brand-rose)' : 'var(--brand-amber)' }}
                />
              </div>
            </div>
          )}

          {/* Rewards callout */}
          <div className="p-4 rounded-2xl mb-6 flex items-center gap-3"
            style={{ background: 'var(--brand-teal-lt)', border: '1px solid rgba(13,148,136,0.15)' }}>
            <Star size={18} className="fill-[var(--brand-teal)] flex-shrink-0" style={{ color: 'var(--brand-teal)' }} />
            <div>
              <p className="font-heading font-bold text-sm" style={{ color: 'var(--brand-teal)' }}>
                Earn {offer.rewardPoints || 10} Reward Points
              </p>
              <p className="font-body text-xs mt-0.5" style={{ color: 'var(--brand-teal)', opacity: 0.75 }}>
                Points credited instantly on claim. Redeemable for future discounts.
              </p>
            </div>
          </div>

          {/* Terms */}
          {offer.terms && (
            <div className="mb-6">
              <div className="flex items-center gap-2 mb-2">
                <Shield size={14} className="text-[var(--text-muted)]" />
                <p className="font-heading font-bold text-sm text-[var(--text-secondary)]">Terms & Conditions</p>
              </div>
              <p className="font-body text-sm text-[var(--text-muted)] leading-relaxed pl-5">
                {offer.terms}
              </p>
            </div>
          )}
        </motion.div>
      </div>

      {/* Sticky CTA */}
      <motion.div
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        transition={{ delay: 0.3, duration: 0.4, ease: [0.34,1.56,0.64,1] }}
        className="fixed bottom-0 left-0 right-0 z-50 p-4"
        style={{
          background: 'var(--glass-heavy)',
          backdropFilter: 'blur(24px) saturate(200%)',
          WebkitBackdropFilter: 'blur(24px) saturate(200%)',
          borderTop: '1px solid var(--glass-border)',
        }}
      >
        <div className="max-w-2xl mx-auto flex items-center gap-3">
          <div className="flex-1">
            {isEndingSoon ? (
              <p className="font-body font-semibold text-sm text-[var(--brand-rose)] flex items-center gap-1">
                <Clock size={12} /> Less than {Math.ceil(urgencyHours!)}h remaining
              </p>
            ) : (
              <p className="font-body text-sm text-[var(--text-muted)]">
                {offer.maxRedemptions - offer.redemptionsCount} coupons left
              </p>
            )}
          </div>
          <button
            onClick={handleClaim}
            disabled={claiming || claimed}
            className={`btn-primary px-8 py-3.5 rounded-2xl text-base font-bold transition-all duration-300 flex items-center gap-2 ${
              claimed ? '!from-teal-500 !via-teal-500 !to-teal-600' : ''
            }`}
          >
            {claimed ? (
              <>✓ Coupon Ready!</>
            ) : claiming ? (
              <>
                <span className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
                Claiming...
              </>
            ) : (
              <>Claim Free Coupon →</>
            )}
          </button>
        </div>
      </motion.div>
    </div>
  );
}
