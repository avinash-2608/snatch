import { View, FlatList, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/lib/store';
import { router } from 'expo-router';

const T = { amber: '#F59E0B', teal: '#0D9488', bg: '#F7F6F3', text: '#0F0F0E', muted: '#7A7870', surface: '#FFF' };

export default function CouponsScreen() {
  const { isAuthenticated } = useAuthStore();
  const { data: coupons, isLoading } = useQuery({
    queryKey: ['my-coupons'],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return [];
      const { data } = await supabase.from('coupons').select('*, offer:offers(title, discount_value, offer_type, valid_until, store:stores(name))').eq('user_id', user.id).order('claimed_at', { ascending: false });
      return data ?? [];
    },
    enabled: isAuthenticated,
  });

  return (
    <View style={styles.container}>
      <Text style={styles.title}>My Coupons</Text>
      <FlatList
        data={coupons ?? []}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
        ListEmptyComponent={<Text style={styles.empty}>{isLoading ? 'Loading...' : 'No coupons yet. Claim offers from the Discover tab.'}</Text>}
        renderItem={({ item }) => {
          const offer = item.offer as { title?: string; store?: { name?: string } } | undefined;
          const status = item.status as string;
          return (
            <TouchableOpacity style={styles.card} onPress={() => router.push(`/coupon/${item.id}`)}>
              <Text style={styles.cardTitle}>{offer?.title ?? 'Offer'}</Text>
              <Text style={styles.cardStore}>{offer?.store?.name ?? 'Store'}</Text>
              <View style={[styles.badge, status === 'ACTIVE' ? { backgroundColor: '#CCFBF1' } : { backgroundColor: '#FEE2E2' }]}>
                <Text style={[styles.badgeText, { color: status === 'ACTIVE' ? T.teal : T.muted }]}>{status}</Text>
              </View>
            </TouchableOpacity>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: T.bg, paddingTop: 64 },
  title: { fontSize: 24, fontWeight: '900', color: T.text, paddingHorizontal: 16, marginBottom: 16 },
  empty: { textAlign: 'center', color: T.muted, padding: 40 },
  card: { backgroundColor: T.surface, borderRadius: 16, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: '#EEEDE9' },
  cardTitle: { fontSize: 16, fontWeight: '700', color: T.text },
  cardStore: { fontSize: 12, color: T.muted, marginTop: 4 },
  badge: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 99, marginTop: 8 },
  badgeText: { fontSize: 11, fontWeight: '700' },
});
