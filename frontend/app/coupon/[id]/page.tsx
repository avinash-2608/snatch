'use client';

import { useQuery } from '@tanstack/react-query';
import { QRCodeSVG } from 'qrcode.react';
import { motion } from 'framer-motion';
import { couponApi } from '@/lib/api';
import Navbar from '@/components/shared/Navbar';
import { MapPin, Clock, Star, Copy, Share2, CheckCircle, AlertTriangle, XCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';

const STATUS_CONFIG = {
  ACTIVE: { label: 'Active', icon: CheckCircle, color: 'var(--brand-teal)', bg: 'var(--brand-teal-lt)' },
  REDEEMED: { label: 'Used', icon: CheckCircle, color: 'var(--brand-teal)', bg: 'var(--brand-teal-lt)' },
  EXPIRED: { label: 'Expired', icon: XCircle, color: 'var(--brand-rose)', bg: 'rgba(244,63,94,0.10)' },
  INVALID: { label: 'Invalid', icon: AlertTriangle, color: 'var(--brand-rose)', bg: 'rgba(244,63,94,0.10)' },
};

function Countdown({ expiresAt }: { expiresAt: string }) {
  const [timeLeft, setTimeLeft] = useState('');
  useEffect(() => {
    const update = () => {
      const diff = new Date(expiresAt).getTime() - Date.now();
      if (diff <= 0) { setTimeLeft('Expired'); return; }
      const h = Math.floor(diff / (1000 * 60 * 60));
      const m = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const s = Math.floor((diff % (1000 * 60)) / 1000);
      setTimeLeft(`${h.toString().padStart(2,'0')}:${m.toString().padStart(2,'0')}:${s.toString().padStart(2,'0')}`);
    };
    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, [expiresAt]);
  return <>{timeLeft}</>;
}

export default function CouponPage({ params }: { params: { id: string } }) {
  const [scanRevealed, setScanRevealed] = useState(false);
  const [copied, setCopied] = useState(false);

  const { data: coupon, isLoading } = useQuery({
    queryKey: ['coupon', params.id],
    queryFn: () => couponApi.getCoupon(params.id),
    select: (d) => d.data.coupon,
  });

  useEffect(() => {
    const timer = setTimeout(() => setScanRevealed(true), 1500);
    return () => clearTimeout(timer);
  }, []);

  const copyToken = () => {
    if (!coupon?.token) return;
    navigator.clipboard.writeText(coupon.token);
    setCopied(true);
    toast.success('Token copied!');
    setTimeout(() => setCopied(false), 2000);
  };

  const hoursLeft = coupon ? (new Date(coupon.expiresAt).getTime() - Date.now()) / (1000 * 60 * 60) : null;
  const isEndingSoon = hoursLeft !== null && hoursLeft < 24 && hoursLeft > 0;

  if (isLoading) {
    return (
      <div className="min-h-screen" style={{ background: 'var(--bg-base)' }}>
        <Navbar />
        <div className="flex items-center justify-center pt-32">
          <div className="w-10 h-10 rounded-full border-3 border-[var(--brand-amber)] border-t-transparent animate-spin" />
        </div>
      </div>
    );
  }

  if (!coupon) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--bg-base)' }}>
        <div className="text-center">
          <p className="text-4xl mb-4">🎟</p>
          <h2 className="font-heading font-bold text-xl text-[var(--text-primary)] mb-2">Coupon not found</h2>
          <p className="font-body text-[var(--text-muted)]">This coupon may have been removed</p>
        </div>
      </div>
    );
  }

  const statusConfig = STATUS_CONFIG[coupon.status as keyof typeof STATUS_CONFIG] || STATUS_CONFIG.ACTIVE;
  const StatusIcon = statusConfig.icon;
  const offer = coupon.offer;
  const store = coupon.offer?.store;

  return (
    <div className="min-h-screen pb-20" style={{ background: 'var(--bg-base)' }}>
      <Navbar />
      {/* Amber gradient bg */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[400px]"
          style={{ background: 'radial-gradient(ellipse at center, rgba(245,158,11,0.10) 0%, transparent 70%)' }} />
      </div>

      <div className="max-w-md mx-auto px-4 pt-24 relative z-10">
        {/* Confetti animation placeholder */}
        {coupon.status === 'ACTIVE' && (
          <motion.div
            initial={{ opacity: 1 }}
            animate={{ opacity: 0 }}
            transition={{ delay: 2, duration: 1 }}
            className="fixed inset-0 pointer-events-none z-50 flex items-start justify-center pt-24"
          >
            {Array.from({ length: 20 }).map((_, i) => (
              <motion.div
                key={i}
                initial={{ y: -20, x: (Math.random() - 0.5) * 200, opacity: 1, rotate: 0 }}
                animate={{ y: 400, x: (Math.random() - 0.5) * 400, opacity: 0, rotate: Math.random() * 720 }}
                transition={{ duration: 2 + Math.random(), delay: Math.random() * 0.5, ease: 'easeIn' }}
                className="absolute w-3 h-3 rounded-sm"
                style={{ background: ['#F59E0B', '#0D9488', '#7C3AED', '#F43F5E', '#EAB308'][i % 5] }}
              />
            ))}
          </motion.div>
        )}

        {/* Main coupon card */}
        <motion.div
          initial={{ opacity: 0, scale: 0.88, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.34,1.56,0.64,1] }}
          className="rounded-3xl overflow-hidden"
          style={{ boxShadow: 'var(--shadow-xl)', border: '1px solid var(--border-subtle)' }}
        >
          {/* Store header */}
          <div className="px-6 py-5 flex items-center gap-4 border-b border-[var(--border-subtle)]"
            style={{ background: 'var(--bg-surface)' }}>
            <div className="w-14 h-14 rounded-2xl overflow-hidden flex-shrink-0 border-2 border-[var(--border-subtle)]">
              {store?.logoUrl ? (
                <img src={store.logoUrl} alt={store.name} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-amber-100 to-amber-200 dark:from-amber-900/30 dark:to-amber-800/20 flex items-center justify-center">
                  <span className="font-heading font-bold text-xl text-[var(--brand-amber)]">{store?.name?.[0]}</span>
                </div>
              )}
            </div>
            <div>
              <p className="font-heading font-bold text-base text-[var(--text-primary)]">{store?.name}</p>
              <p className="font-body text-xs text-[var(--text-muted)] flex items-center gap-1">
                <MapPin size={10} /> {store?.address}
              </p>
            </div>
          </div>

          {/* QR section */}
          <div className="px-6 py-8 flex flex-col items-center" style={{ background: 'var(--bg-surface)' }}>
            <p className="font-heading font-bold text-2xl text-[var(--text-primary)] text-center mb-1">{offer?.title}</p>
            <div className="flex items-baseline gap-1 mb-6">
              <span className="font-display font-black text-4xl text-[var(--brand-amber)]">
                {offer?.offerType === 'PERCENT_DISCOUNT' ? `${offer.discountValue}%` :
                 offer?.offerType === 'FLAT_DISCOUNT' ? `₹${offer.discountValue}` :
                 offer?.offerType === 'BOGO' ? 'B1G1' : `${offer?.discountValue}% Cash`}
              </span>
              <span className="font-heading font-bold text-xl text-[var(--text-secondary)]">OFF</span>
            </div>

            {/* QR Code with scan animation */}
            <div className="relative w-52 h-52 rounded-3xl overflow-hidden p-3 mb-5"
              style={{ background: '#FFFFFF', border: '3px solid var(--border-subtle)' }}>
              {!scanRevealed && (
                <motion.div
                  initial={{ y: 0 }}
                  animate={{ y: '100%' }}
                  transition={{ duration: 1.5, ease: 'linear' }}
                  className="absolute inset-x-0 h-0.5 z-10"
                  style={{ background: 'linear-gradient(90deg, transparent, var(--brand-amber), transparent)' }}
                />
              )}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: scanRevealed ? 1 : 0.3 }}
                transition={{ duration: 0.5 }}
                className="w-full h-full flex items-center justify-center"
              >
                {coupon.qrData && coupon.qrData.startsWith('data:image') ? (
                  <img src={coupon.qrData} alt="QR Code" className="w-full h-full object-contain" />
                ) : (
                  <QRCodeSVG
                    value={coupon.token || 'INVALID'}
                    size={180}
                    level="H"
                    fgColor="#0F0F0E"
                    bgColor="#FFFFFF"
                  />
                )}
              </motion.div>
            </div>

            {/* Status badge */}
            <div className="flex items-center gap-2 px-4 py-2 rounded-full mb-4"
              style={{ background: statusConfig.bg }}>
              <StatusIcon size={14} style={{ color: statusConfig.color }} />
              <span className="font-body font-semibold text-sm" style={{ color: statusConfig.color }}>
                {statusConfig.label}
              </span>
              {coupon.status === 'ACTIVE' && (
                <span className="w-2 h-2 rounded-full animate-pulse" style={{ background: statusConfig.color }} />
              )}
            </div>

            {/* Token */}
            <div className="flex items-center gap-2 w-full">
              <div className="flex-1 px-4 py-3 rounded-xl font-mono text-sm text-center tracking-widest"
                style={{ background: 'var(--bg-sunken)', color: 'var(--text-primary)', border: '1px solid var(--border-subtle)' }}>
                {coupon.token}
              </div>
              <button onClick={copyToken}
                className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 transition-all hover:scale-110"
                style={{ background: copied ? 'var(--brand-teal-lt)' : 'var(--bg-sunken)', border: '1px solid var(--border-subtle)' }}>
                {copied
                  ? <CheckCircle size={16} style={{ color: 'var(--brand-teal)' }} />
                  : <Copy size={16} className="text-[var(--text-muted)]" />}
              </button>
            </div>
          </div>

          {/* Bottom dashed divider */}
          <div className="relative h-px" style={{ background: 'var(--border-subtle)' }}>
            <div className="absolute left-0 -top-3.5 w-7 h-7 rounded-full" style={{ background: 'var(--bg-base)' }} />
            <div className="absolute right-0 -top-3.5 w-7 h-7 rounded-full" style={{ background: 'var(--bg-base)' }} />
          </div>

          {/* Footer info */}
          <div className="px-6 py-4 space-y-2" style={{ background: 'var(--bg-surface)' }}>
            <div className="flex items-center justify-between">
              <span className="font-body text-xs text-[var(--text-muted)]">Valid until</span>
              <span className="font-mono text-xs font-semibold text-[var(--text-primary)]">
                {new Date(offer?.validUntil || coupon.expiresAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
              </span>
            </div>
            {isEndingSoon && coupon.status === 'ACTIVE' && (
              <div className="flex items-center justify-between">
                <span className="font-body text-xs text-[var(--brand-rose)] flex items-center gap-1">
                  <Clock size={11} /> Expires in
                </span>
                <span className="font-mono text-sm font-black" style={{ color: 'var(--brand-rose)' }}>
                  <Countdown expiresAt={coupon.expiresAt} />
                </span>
              </div>
            )}
            <div className="flex items-center justify-between">
              <span className="font-body text-xs text-[var(--text-muted)]">Claimed on</span>
              <span className="font-mono text-xs text-[var(--text-secondary)]">
                {new Date(coupon.claimedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
          </div>
        </motion.div>

        {/* Action buttons */}
        {coupon.status === 'ACTIVE' && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4, duration: 0.4 }}
            className="flex gap-3 mt-5"
          >
            <button className="btn-ghost flex-1 py-3.5 rounded-2xl text-sm gap-2">
              <Share2 size={15} /> Share
            </button>
            <button className="btn-primary flex-1 py-3.5 rounded-2xl text-sm gap-2">
              <MapPin size={15} /> Navigate to Store
            </button>
          </motion.div>
        )}

        {/* Redeemed state */}
        {coupon.status === 'REDEEMED' && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-5 p-4 rounded-2xl text-center"
            style={{ background: 'var(--brand-teal-lt)', border: '1px solid rgba(13,148,136,0.20)' }}
          >
            <CheckCircle size={20} className="mx-auto mb-2" style={{ color: 'var(--brand-teal)' }} />
            <p className="font-heading font-bold text-sm" style={{ color: 'var(--brand-teal)' }}>Successfully Redeemed!</p>
            <p className="font-body text-xs text-[var(--brand-teal)] opacity-70 mt-1">
              Used on {coupon.redeemedAt ? new Date(coupon.redeemedAt).toLocaleDateString('en-IN') : '—'}
            </p>
          </motion.div>
        )}

        {/* Rewards earned */}
        {coupon.status === 'ACTIVE' && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            className="mt-4 flex items-center gap-2 p-3 rounded-xl justify-center"
            style={{ background: 'var(--brand-teal-lt)', border: '1px solid rgba(13,148,136,0.15)' }}
          >
            <Star size={14} className="fill-[var(--brand-teal)]" style={{ color: 'var(--brand-teal)' }} />
            <span className="font-body text-sm font-semibold" style={{ color: 'var(--brand-teal)' }}>
              +{offer?.rewardPoints || 10} reward points earned on this claim
            </span>
          </motion.div>
        )}
      </div>
    </div>
  );
}
