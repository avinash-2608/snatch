import { Stack, useRouter } from 'expo-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/lib/store';

const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 60_000, retry: 1 } } });

function mapUser(row: Record<string, unknown> | null): import('@/lib/store').User | null {
  if (!row) return null;
  return {
    id: row.id as string,
    email: (row.email as string) ?? '',
    name: (row.name as string) ?? '',
    role: (row.role as string) ?? 'USER',
    tier: (row.tier as string) ?? 'BRONZE',
    rewardPoints: (row.reward_points as number) ?? 0,
    radiusPref: row.radius_pref as number | undefined,
    lat: row.lat as number | undefined,
    lng: row.lng as number | undefined,
  };
}

export default function RootLayout() {
  const { setUser, setSession } = useAuthStore();
  const router = useRouter();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      setSession(session);
      if (session) {
        const { data } = await supabase.from('users').select('*').eq('id', session.user.id).single();
        setUser(mapUser(data as Record<string, unknown> | null));
      }
      setReady(true);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
      setSession(session);
      if (session) {
        const { data } = await supabase.from('users').select('*').eq('id', session.user.id).single();
        setUser(mapUser(data as Record<string, unknown> | null));
      } else {
        setUser(null);
        router.replace('/(auth)/login');
      }
    });
    return () => subscription.unsubscribe();
  }, [setUser, setSession, router]);

  if (!ready) return null;

  return (
    <QueryClientProvider client={queryClient}>
      <Stack screenOptions={{ headerShown: false }} />
    </QueryClientProvider>
  );
}
