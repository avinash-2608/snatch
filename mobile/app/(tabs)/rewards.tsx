import { View, Text, StyleSheet, FlatList } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/lib/store';

const T = { amber: '#F59E0B', teal: '#0D9488', bg: '#F7F6F3', text: '#0F0F0E', muted: '#7A7870' };

export default function RewardsScreen() {
  const { user } = useAuthStore();
  const { data: wallet } = useQuery({
    queryKey: ['rewards-wallet'],
    queryFn: async () => {
      const { data: { user: u } } = await supabase.auth.getUser();
      if (!u) return null;
      const [p, t] = await Promise.all([
        supabase.from('users').select('reward_points, tier').eq('id', u.id).single(),
        supabase.from('reward_transactions').select('*').eq('user_id', u.id).order('created_at', { ascending: false }).limit(20),
      ]);
      return { points: (p.data?.reward_points as number) ?? 0, tier: (p.data?.tier as string) ?? 'BRONZE', transactions: t.data ?? [] };
    },
    enabled: !!user,
  });

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Rewards</Text>
      <View style={styles.card}>
        <Text style={styles.points}>{wallet?.points ?? 0}</Text>
        <Text style={styles.label}>Reward Points</Text>
        <View style={styles.tierBadge}><Text style={styles.tierText}>{wallet?.tier ?? 'BRONZE'}</Text></View>
      </View>
      <Text style={styles.subtitle}>Recent activity</Text>
      <FlatList
        data={wallet?.transactions ?? []}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingBottom: 100 }}
        renderItem={({ item }) => (
          <View style={styles.row}>
            <Text style={styles.rowType}>{item.type === 'earn' ? '+' : ''}{item.points} pts</Text>
            <Text style={styles.rowSource}>{item.source}</Text>
            <Text style={styles.rowDate}>{new Date(item.created_at).toLocaleDateString()}</Text>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: T.bg, paddingTop: 64, padding: 16 },
  title: { fontSize: 24, fontWeight: '900', color: T.text, marginBottom: 16 },
  card: { backgroundColor: '#FFF', borderRadius: 20, padding: 24, marginBottom: 24, borderWidth: 1, borderColor: '#EEEDE9', alignItems: 'center' },
  points: { fontSize: 42, fontWeight: '900', color: T.amber },
  label: { fontSize: 14, color: T.muted, marginTop: 4 },
  tierBadge: { marginTop: 12, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 99, backgroundColor: '#FEF3C7' },
  tierText: { fontSize: 12, fontWeight: '800', color: T.amber },
  subtitle: { fontSize: 16, fontWeight: '700', color: T.text, marginBottom: 12 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#EEEDE9' },
  rowType: { fontSize: 14, fontWeight: '700', color: T.teal, width: 80 },
  rowSource: { flex: 1, fontSize: 13, color: T.text },
  rowDate: { fontSize: 11, color: T.muted },
});
