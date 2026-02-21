import { View, Text, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/lib/store';
import { router } from 'expo-router';

const T = { amber: '#F59E0B', bg: '#F7F6F3', text: '#0F0F0E', muted: '#7A7870', surface: '#FFF', border: '#EEEDE9' };

export default function ProfileScreen() {
  const { user, logout } = useAuthStore();

  const handleLogout = async () => {
    await supabase.auth.signOut();
    logout();
    router.replace('/(auth)/login');
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Profile</Text>
      <View style={styles.card}>
        <Text style={styles.name}>{user?.name ?? 'User'}</Text>
        <Text style={styles.email}>{user?.email ?? ''}</Text>
        <View style={styles.badge}><Text style={styles.badgeText}>{user?.tier ?? 'BRONZE'}</Text></View>
        <Text style={styles.points}>{user?.rewardPoints ?? 0} reward points</Text>
      </View>
      <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
        <Text style={styles.logoutText}>Log out</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: T.bg, paddingTop: 64, padding: 16 },
  title: { fontSize: 24, fontWeight: '900', color: T.text, marginBottom: 16 },
  card: { backgroundColor: T.surface, borderRadius: 20, padding: 24, marginBottom: 24, borderWidth: 1, borderColor: T.border },
  name: { fontSize: 20, fontWeight: '800', color: T.text },
  email: { fontSize: 14, color: T.muted, marginTop: 4 },
  badge: { alignSelf: 'flex-start', marginTop: 12, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 99, backgroundColor: '#FEF3C7' },
  badgeText: { fontSize: 12, fontWeight: '800', color: T.amber },
  points: { marginTop: 12, fontSize: 14, color: T.muted },
  logoutBtn: { padding: 16, borderRadius: 14, backgroundColor: '#FEE2E2', alignItems: 'center' },
  logoutText: { fontSize: 16, fontWeight: '700', color: '#B91C1C' },
});
