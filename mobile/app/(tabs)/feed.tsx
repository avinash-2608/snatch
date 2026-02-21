import { View, FlatList, Text, RefreshControl, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/lib/store';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import * as Location from 'expo-location';
import OfferCard from '@/components/OfferCard';

const FILTERS = ['All', 'Near Me', 'Ending Soon', 'Top Rated', 'New'];
const T = { amber: '#F59E0B', bg: '#F7F6F3', text: '#0F0F0E', muted: '#7A7870', surface: '#FFF', border: '#EEEDE9' };

async function fetchFeed(page: number, filter: string) {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) return { offers: [], hasMore: false };
  const res = await fetch(`${process.env.EXPO_PUBLIC_SUPABASE_URL}/functions/v1/recommendation-engine`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
    body: JSON.stringify({ page, limit: 20, filter }),
  });
  return res.json();
}

export default function FeedScreen() {
  const { user, isAuthenticated } = useAuthStore();
  const [filter, setFilter] = useState('All');
  const [page, setPage] = useState(0);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['mobile-feed', page, filter],
    queryFn: () => fetchFeed(page, filter),
    enabled: isAuthenticated,
  });

  useEffect(() => {
    if (!isAuthenticated) router.replace('/(auth)/login');
  }, [isAuthenticated]);

  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return;
      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const { data: { user: u } } = await supabase.auth.getUser();
      if (u) await supabase.from('users').update({ lat: loc.coords.latitude, lng: loc.coords.longitude }).eq('id', u.id);
    })();
  }, []);

  const greeting = () => { const h = new Date().getHours(); if (h < 12) return 'Good morning'; if (h < 17) return 'Good afternoon'; return 'Good evening'; };

  return (
    <View style={styles.container}>
      <FlatList
        data={data?.offers ?? []}
        keyExtractor={(item) => item.id}
        refreshControl={<RefreshControl refreshing={isLoading} onRefresh={() => refetch()} tintColor={T.amber} />}
        contentContainerStyle={{ paddingBottom: 100 }}
        ListHeaderComponent={
          <View>
            <View style={styles.header}>
              <Text style={styles.greeting}>{greeting()},</Text>
              <Text style={styles.name}>{user?.name?.split(' ')[0] ?? 'Explorer'}</Text>
            </View>
            <FlatList
              horizontal
              data={FILTERS}
              keyExtractor={(i) => i}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 12 }}
              renderItem={({ item }) => (
                <TouchableOpacity onPress={() => { setFilter(item); setPage(0); }} style={[styles.pill, filter === item && styles.pillActive]}>
                  <Text style={[styles.pillText, filter === item && styles.pillTextActive]}>{item}</Text>
                </TouchableOpacity>
              )}
            />
          </View>
        }
        ListEmptyComponent={<View style={styles.empty}><Text style={styles.emptyText}>{isLoading ? 'Loading...' : 'No offers nearby.'}</Text></View>}
        renderItem={({ item }) => <OfferCard offer={item} onClaimed={() => refetch()} />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: T.bg },
  header: { paddingTop: 64, paddingHorizontal: 20, paddingBottom: 16 },
  greeting: { fontSize: 14, color: T.muted, fontWeight: '500' },
  name: { fontSize: 26, color: T.text, fontWeight: '900', marginTop: 2 },
  pill: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 99, borderWidth: 1.5, borderColor: T.border, marginRight: 8, backgroundColor: T.surface },
  pillActive: { backgroundColor: T.amber, borderColor: T.amber },
  pillText: { fontSize: 13, fontWeight: '600', color: T.muted },
  pillTextActive: { color: '#FFF' },
  empty: { padding: 40, alignItems: 'center' },
  emptyText: { color: T.muted, textAlign: 'center' },
});
