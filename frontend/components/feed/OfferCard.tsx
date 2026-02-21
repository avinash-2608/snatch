'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { MapPin, Star, Heart, ChevronRight, Zap, TrendingUp, Sparkles } from 'lucide-react';
import { couponApi } from '@/lib/api';
import { useAuthStore } from '@/lib/store';
import toast from 'react-hot-toast';
import Link from 'next/link';
import { formatDistanceToNow } from 'date-fns';

interface OfferCardProps {
  offer: any;
  variant?: 'full' | 'mini' | 'dark';
  onClaimed?: () => void;
}

const BADGE_MAP: Record<string, { label: string; className: string }> = {
  'ENDING SOON': { label: '⏰ ENDING SOON', className: 'badge-ending-soon' },
  trending: { label: '🔥 TRENDING', className: 'badge-trending' },
  sponsored: { label: '✦ SPONSORED', className: 'badge-sponsored' },
  'ai-pick': { label: '✦ AI PICK', className: 'badge-ai-pick' },
};

const OFFER_TYPE_LABELS: Record<string, string> = {
  PERCENT_DISCOUNT: 'OFF',
  FLAT_DISCOUNT: '₹ OFF',
  BOGO: 'B1G1',
  CASHBACK: 'CASHBACK',
};

export default function OfferCard({ offer, variant = 'full', onClaimed }: OfferCardProps) {
  const { isAuthenticated } = useAuthStore();
  const [claiming, setClaiming] = useState(false);
  const [claimed, setClaimed] = useState(false);
  const [saved, setSaved] = useState(false);

  const urgencyHours = (new Date(offer.validUntil).getTime() - Date.now()) / (1000 * 60 * 60);
  const isEndingSoon = urgencyHours < 24;
  const percentFilled = Math.round((offer.redemptionsCount / offer.maxRedemptions) * 100);
  const remaining = offer.maxRedemptions - offer.redemptionsCount;

  const badge = isEndingSoon ? 'ENDING SOON' : offer.isBoosted ? 'sponsored' : offer.claimsLast24h > 20 ? 'trending' : null;

  const discountDisplay = offer.offerType === 'PERCENT_DISCOUNT'
    ? `${offer.discountValue}%`
    : offer.offerType === 'FLAT_DISCOUNT'
    ? `₹${offer.discountValue}`
    : offer.offerType === 'BOGO'
    ? 'B1G1'
    : `${offer.discountValue}% CASHBACK`;

  const handleClaim = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (!isAuthenticated) { toast.error('Please login to claim offers'); return; }
    if (claiming || claimed) return;

    setClaiming(true);
    try {
      const { data } = await couponApi.claim(offer.id);
      setClaimed(true);
      toast.success(`🎉 Coupon claimed! +${data.coupon.offer?.rewardPoints || 10} pts`);
      onClaimed?.();
      setTimeout(() => window.location.href = `/coupon/${data.coupon.id}`, 1200);
    } catch (err: any) {
      toast.error(err?.response?.data?.error || 'Could not claim offer');
    } finally {
      setClaiming(false);
    }
  };

  if (variant === 'mini') {
    return (
      <motion.div
        whileHover={{ y: -4, scale: 1.01 }}
        transition={{ duration: 0.25, ease: [0.34,1.56,0.64,1] }}
        className={`card rounded-2xl overflow-hidden flex-shrink-0 ${variant === 'mini' ? 'w-52' : 'w-full'} cursor-pointer`}
        style={{ background: 'var(--bg-surface)' }}
      >
        <Link href={`/offer/${offer.id}`}>
          <div className="relative h-28 overflow-hidden">
            {offer.imageUrl || offer.storeLogoUrl ? (
              <img
                src={offer.imageUrl || `https://source.unsplash.com/400x300/?${offer.storeCategory || 'store'}`}
                alt={offer.title}
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-amber-100 to-amber-200 dark:from-amber-900/30 dark:to-amber-800/20" />
            )}
            {badge && (
              <div className="absolute top-2 left-2">
                <span className={BADGE_MAP[badge]?.className}>{BADGE_MAP[badge]?.label}</span>
              </div>
            )}
            <div className="absolute bottom-2 right-2">
              <span className="glass-dark px-2 py-0.5 rounded-full text-white text-[10px] font-mono flex items-center gap-1">
                <MapPin size={9} /> {offer.distanceKm || '?'}km
              </span>
            </div>
          </div>

          <div className="p-3.5">
            <p className="text-[var(--brand-amber)] font-body font-semibold text-[10px] uppercase tracking-widest mb-1">
              {offer.storeCategory || 'Offer'}
            </p>
            <p className="font-heading font-bold text-sm text-[var(--text-primary)] line-clamp-2 leading-tight mb-2">
              {offer.title}
            </p>
            <div className="flex items-center justify-between mb-3">
              <span className="font-heading font-black text-lg text-[var(--brand-amber)]">{discountDisplay}</span>
              <span className="text-[var(--text-muted)] font-mono text-xs">
                <Star size={10} className="inline fill-amber-400 text-amber-400 mr-0.5" />{offer.storeRating || '4.5'}
              </span>
            </div>
          </div>
        </Link>
        <div className="px-3.5 pb-3.5">
          <button
            onClick={handleClaim}
            disabled={claiming || claimed}
            className={`btn-primary w-full h-9 rounded-xl text-xs transition-all ${
              claimed ? '!bg-gradient-to-r !from-teal-500 !to-teal-600' : ''
            }`}
          >
            {claimed ? '✓ Claimed!' : claiming ? 'Claiming...' : 'Claim Now'}
          </button>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      whileHover={{ y: -5 }}
      transition={{ duration: 0.3, ease: [0.34,1.56,0.64,1] }}
      className="card rounded-2xl overflow-hidden group"
    >
      {/* Image */}
      <Link href={`/offer/${offer.id}`}>
        <div className="relative overflow-hidden" style={{ aspectRatio: '16/9' }}>
          <img
            src={offer.imageUrl || `https://source.unsplash.com/800x450/?${offer.storeCategory || 'shopping'}`}
            alt={offer.title}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-transparent to-black/30" />

          {/* Badges */}
          <div className="absolute top-3 left-3">
            {badge && <span className={BADGE_MAP[badge]?.className}>{BADGE_MAP[badge]?.label}</span>}
          </div>

          {/* Save button */}
          <button
            onClick={(e) => { e.preventDefault(); setSaved(!saved); }}
            className="absolute top-3 right-3 w-8 h-8 glass-dark rounded-full flex items-center justify-center transition-transform hover:scale-110"
          >
            <Heart
              size={14}
              className={saved ? 'fill-rose-500 text-rose-500' : 'text-white'}
            />
          </button>

          {/* Distance */}
          <div className="absolute bottom-3 right-3">
            <span className="glass-dark px-2.5 py-1 rounded-full text-white text-xs font-mono flex items-center gap-1">
              <MapPin size={10} /> {offer.distanceKm || '?'}km
            </span>
          </div>
        </div>

        {/* Content */}
        <div className="p-4 md:p-5">
          <div className="flex items-center justify-between mb-2">
            <span className="bg-amber-100 dark:bg-amber-900/30 text-[var(--brand-amber)] font-body font-semibold text-[10px] uppercase tracking-widest px-2.5 py-1 rounded-full">
              {offer.storeCategory || 'Offer'}
            </span>
            <span className="font-mono text-xs text-[var(--text-secondary)] flex items-center gap-1">
              <Star size={11} className="fill-amber-400 text-amber-400" />
              {offer.storeRating || '4.5'}
            </span>
          </div>

          <p className="text-[var(--text-secondary)] font-body font-semibold text-xs mb-1">
            {offer.storeName}
          </p>

          <h3 className="font-display font-bold text-xl text-[var(--text-primary)] line-clamp-2 leading-snug mb-2">
            {offer.title}
          </h3>

          {offer.description && (
            <p className="font-body text-sm text-[var(--text-secondary)] line-clamp-2 leading-relaxed mb-3">
              {offer.description}
            </p>
          )}

          <div className="border-t border-[var(--border-subtle)] my-3" />

          <div className="flex items-center justify-between mb-2">
            <span className="bg-[var(--brand-amber)] text-white font-heading font-black text-lg px-3 py-1 rounded-lg">
              {discountDisplay} {OFFER_TYPE_LABELS[offer.offerType] || 'OFF'}
            </span>
            {offer.minPurchase > 0 && (
              <span className="font-body text-xs text-[var(--text-muted)]">
                Min ₹{offer.minPurchase}
              </span>
            )}
          </div>

          <div className="flex items-center gap-3 mt-2 mb-3">
            <span className="font-body text-xs text-[var(--text-muted)] flex items-center gap-1">
              📅 Valid till {new Date(offer.validUntil).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
            </span>
            {remaining < 100 && (
              <span className={`font-mono text-xs font-semibold ${remaining < 20 ? 'text-[var(--brand-rose)]' : 'text-[var(--text-muted)]'}`}>
                🎟 {remaining} left
              </span>
            )}
          </div>

          {/* Redemption progress */}
          {percentFilled > 50 && (
            <div className="mb-3">
              <div className="h-1 bg-[var(--border-subtle)] rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${percentFilled}%`,
                    background: percentFilled > 80 ? 'var(--brand-rose)' : 'var(--brand-amber)',
                  }}
                />
              </div>
              <p className="text-[10px] text-[var(--text-muted)] mt-1 font-mono">{percentFilled}% claimed</p>
            </div>
          )}

          {/* Rewards callout */}
          {offer.rewardPoints > 0 && (
            <div
              className="flex items-center gap-2 px-3 py-2 rounded-xl mb-3"
              style={{ background: 'var(--brand-teal-lt)', border: '1px solid rgba(13,148,136,0.15)' }}
            >
              <Star size={12} className="fill-[var(--brand-teal)] text-[var(--brand-teal)] flex-shrink-0" />
              <span className="font-body text-xs font-medium text-[var(--brand-teal)]">
                Earn {offer.rewardPoints} reward points on claim
              </span>
            </div>
          )}
        </div>
      </Link>

      {/* Action Row */}
      <div className="px-4 md:px-5 pb-4 md:pb-5 flex gap-2">
        <button
          onClick={(e) => { e.preventDefault(); setSaved(!saved); }}
          className="btn-ghost flex-1 h-9 rounded-xl text-xs"
        >
          <Heart size={13} className={saved ? 'fill-rose-500 text-rose-500' : ''} />
          {saved ? 'Saved' : 'Save'}
        </button>
        <button
          onClick={handleClaim}
          disabled={claiming || claimed}
          className={`btn-primary flex-1 h-9 rounded-xl text-xs transition-all duration-300 ${
            claimed ? '!bg-gradient-to-r !from-teal-500 !to-teal-600 shadow-teal' : 'shadow-amber'
          }`}
        >
          {claimed ? (
            <><span>✓</span> Coupon Ready!</>
          ) : claiming ? (
            <><span className="animate-spin">⟳</span> Claiming...</>
          ) : (
            <>Claim Offer <ChevronRight size={13} /></>
          )}
        </button>
      </div>
    </motion.div>
  );
}
