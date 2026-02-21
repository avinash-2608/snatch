import { Tabs } from 'expo-router';
import { Home, Tag, Star, User } from 'lucide-react-native';

const T = { amber: '#F59E0B', muted: '#7A7870', bg: '#FFFFFF', border: '#EEEDE9' };

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: { backgroundColor: T.bg, borderTopColor: T.border, height: 80, paddingBottom: 24 },
        tabBarActiveTintColor: T.amber,
        tabBarInactiveTintColor: T.muted,
      }}
    >
      <Tabs.Screen name="feed" options={{ title: 'Discover', tabBarIcon: ({ color }) => <Home size={22} color={color} /> }} />
      <Tabs.Screen name="coupons" options={{ title: 'My Offers', tabBarIcon: ({ color }) => <Tag size={22} color={color} /> }} />
      <Tabs.Screen name="rewards" options={{ title: 'Rewards', tabBarIcon: ({ color }) => <Star size={22} color={color} /> }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarIcon: ({ color }) => <User size={22} color={color} /> }} />
    </Tabs>
  );
}
