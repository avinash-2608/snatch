import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams, router } from 'expo-router';
import { supabase } from '@/lib/supabase';
import QRCode from 'react-native-qrcode-svg';

const T = { amber: '#F59E0B', teal: '#0D9488', rose: '#F43F5E', bg: '#F7F6F3', surface: '#FFF', text: '#0F0F0E', muted: '#7A7870' };

export default function CouponScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  const { data: coupon, isLoading } = useQuery({
    queryKey: ['mobile-coupon', id],
    queryFn: async () => {
      const { data } = await supabase.from('coupons').select('*, offer:offers(title, discount_value, offer_type, valid_until, reward_points, store:stores(name, address))').eq('id', id).single();
      return data;
    },
    enabled: !!id,
  });

  if (isLoading || !coupon) {
    return <View style={styles.center}><Text style={styles.loading}>Loading...</Text></View>;
  }

  const offer = coupon.offer as { title?: string; store?: { name?: string; address?: string }; reward_points?: number } | undefined;
  const isExpired = coupon.status !== 'ACTIVE' || new Date(coupon.expires_at) < new Date();

  return (
    <View style={styles.container}>
      <Text style={styles.storeName}>{offer?.store?.name}</Text>
      <Text style={styles.storeAddress}>{offer?.store?.address}</Text>
      <Text style={styles.offerTitle}>{offer?.title}</Text>
      <View style={styles.qrWrapper}>
        <QRCode value={coupon.token} size={200} color="#0F0F0E" backgroundColor="#FFFFFF" />
        {isExpired && <View style={styles.expiredOverlay}><Text style={styles.expiredText}>{coupon.status === 'REDEEMED' ? 'USED' : 'EXPIRED'}</Text></View>}
      </View>
      <Text style={styles.token}>{coupon.token}</Text>
      <View style={[styles.statusBadge, { backgroundColor: coupon.status === 'ACTIVE' ? '#CCFBF1' : '#FEE2E2' }]}>
        <Text style={{ color: coupon.status === 'ACTIVE' ? T.teal : T.rose, fontWeight: '800', fontSize: 12 }}>{coupon.status}</Text>
      </View>
      <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
        <Text style={styles.backBtnText}>Back to Feed</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: T.bg, padding: 24, paddingTop: 60, alignItems: 'center' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: T.bg },
  loading: { color: T.amber, fontSize: 18, fontWeight: '800' },
  storeName: { fontSize: 12, fontWeight: '700', color: T.amber, textTransform: 'uppercase', textAlign: 'center' },
  storeAddress: { fontSize: 12, color: T.muted, marginTop: 2, textAlign: 'center', marginBottom: 8 },
  offerTitle: { fontSize: 22, fontWeight: '900', color: T.text, textAlign: 'center', marginBottom: 28 },
  qrWrapper: { backgroundColor: T.surface, padding: 20, borderRadius: 24, marginBottom: 20, position: 'relative' },
  expiredOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(255,255,255,0.88)', alignItems: 'center', justifyContent: 'center', borderRadius: 16 },
  expiredText: { color: T.rose, fontWeight: '900', fontSize: 20 },
  token: { fontFamily: 'monospace', fontSize: 14, fontWeight: '700', color: T.text, letterSpacing: 2, marginBottom: 12 },
  statusBadge: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 99, marginBottom: 20 },
  backBtn: { padding: 14, borderRadius: 14, backgroundColor: T.amber, minWidth: 200, alignItems: 'center' },
  backBtnText: { color: '#FFF', fontWeight: '800' },
});
