import { View, Text, Image, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { supabase } from '@/lib/supabase';
import { router } from 'expo-router';
import { useState } from 'react';

const T = { amber: '#F59E0B', teal: '#0D9488', surface: '#FFF', text: '#0F0F0E', muted: '#7A7870', border: '#EEEDE9' };

function formatDiscount(offer: { offerType: string; discountValue: number }) {
  switch (offer.offerType) {
    case 'PERCENT_DISCOUNT': return `${offer.discountValue}% OFF`;
    case 'FLAT_DISCOUNT': return `₹${offer.discountValue} OFF`;
    case 'BOGO': return 'B1G1 FREE';
    case 'CASHBACK': return `${offer.discountValue}% CASHBACK`;
    default: return 'OFFER';
  }
}

export default function OfferCard({ offer, onClaimed }: { offer: Record<string, unknown>; onClaimed?: () => void }) {
  const [claiming, setClaiming] = useState(false);
  const [claimed, setClaimed] = useState(false);

  const claim = async () => {
    if (claiming || claimed) return;
    setClaiming(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { router.push('/(auth)/login'); return; }
      const fraudRes = await fetch(`${process.env.EXPO_PUBLIC_SUPABASE_URL}/functions/v1/fraud-detect`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ offer_id: offer.id, ip_address: '0.0.0.0' }),
      });
      const { allowed, reason } = await fraudRes.json();
      if (!allowed) { Alert.alert('Cannot Claim', reason); return; }
      const rnd = () => Math.random().toString(36).slice(2, 6).toUpperCase();
      const token = `GEO-${rnd()}-${rnd()}-${rnd()}`;
      const validUntil = offer.validUntil ? new Date(offer.validUntil as string).getTime() : Date.now();
      const expiresAt = new Date(Math.min(validUntil, Date.now() + 48 * 3_600_000));
      const { data: coupon, error } = await supabase.from('coupons').insert({
        offer_id: offer.id,
        user_id: session.user.id,
        token,
        qr_data: JSON.stringify({ token, offerId: offer.id }),
        expires_at: expiresAt.toISOString(),
        status: 'ACTIVE',
      }).select().single();
      if (error) throw error;
      await supabase.rpc('increment_offer_claims', { offer_id: offer.id });
      const pts = (offer.rewardPoints as number) ?? 10;
      const { data: u } = await supabase.from('users').select('reward_points').eq('id', session.user.id).single();
      const newBalance = ((u?.reward_points as number) ?? 0) + pts;
      await supabase.from('users').update({ reward_points: newBalance }).eq('id', session.user.id);
      await supabase.from('reward_transactions').insert({ user_id: session.user.id, type: 'earn', points: pts, source: 'OFFER_CLAIM', reference_id: offer.id, balance_after: newBalance });
      setClaimed(true);
      onClaimed?.();
      router.push(`/coupon/${coupon.id}`);
    } catch (e: unknown) {
      Alert.alert('Error', (e as Error).message ?? 'Could not claim');
    } finally {
      setClaiming(false);
    }
  };

  const store = offer.store as { name?: string; category?: string } | undefined;
  return (
    <View style={styles.card}>
      {offer.imageUrl ? <Image source={{ uri: offer.imageUrl as string }} style={styles.image} resizeMode="cover" /> : <View style={[styles.image, { backgroundColor: '#FEF3C7' }]} />}
      <View style={styles.body}>
        <Text style={styles.category}>{store?.category ?? 'Offer'}</Text>
        <Text style={styles.storeName}>{store?.name ?? 'Store'}</Text>
        <Text style={styles.title}>{String(offer.title)}</Text>
        <Text style={styles.discount}>{formatDiscount(offer as { offerType: string; discountValue: number })}</Text>
        <View style={styles.metaRow}>
          <Text style={styles.meta}>{(offer.distanceKm ?? '—')} km</Text>
          {(offer.rewardPoints as number) > 0 && <Text style={[styles.meta, { color: T.teal }]}>+{offer.rewardPoints} pts</Text>}
        </View>
        <TouchableOpacity style={[styles.claimBtn, (claimed || claiming) && styles.claimBtnDisabled]} onPress={claim} disabled={claiming || claimed}>
          <Text style={styles.claimBtnText}>{claimed ? 'Coupon Ready!' : claiming ? 'Claiming...' : 'Claim Free Coupon'}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: T.surface, borderRadius: 20, marginHorizontal: 16, marginBottom: 14, overflow: 'hidden', shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 10, elevation: 3 },
  image: { width: '100%', height: 140 },
  body: { padding: 16 },
  category: { fontSize: 10, fontWeight: '700', color: T.amber, textTransform: 'uppercase', marginBottom: 2 },
  storeName: { fontSize: 12, color: T.muted, marginBottom: 6 },
  title: { fontSize: 16, fontWeight: '800', color: T.text, marginBottom: 4 },
  discount: { fontSize: 24, fontWeight: '900', color: T.amber, marginBottom: 8 },
  metaRow: { flexDirection: 'row', gap: 12, marginBottom: 14 },
  meta: { fontSize: 11, color: T.muted, fontWeight: '600' },
  claimBtn: { backgroundColor: T.amber, padding: 14, borderRadius: 14, alignItems: 'center' },
  claimBtnDisabled: { opacity: 0.7 },
  claimBtnText: { color: '#FFF', fontWeight: '800', fontSize: 14 },
});
