'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/api';
import { useAuthStore } from '@/lib/store';
import { mapDbUser } from '../../../shared/types';

export function QueryProvider({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60_000,
            retry: 1,
            refetchOnWindowFocus: false,
          },
        },
      })
  );
  const { setAuth, logout } = useAuthStore();

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (session) {
        const { data: profile } = await supabase
          .from('users')
          .select('*')
          .eq('id', session.user.id)
          .single();
        const user = mapDbUser(profile as Record<string, unknown> | null);
        if (user)
          setAuth(user, session.access_token, session.refresh_token ?? '');
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (session) {
        const { data: profile } = await supabase
          .from('users')
          .select('*')
          .eq('id', session.user.id)
          .single();
        const user = mapDbUser(profile as Record<string, unknown> | null);
        if (user)
          setAuth(user, session.access_token, session.refresh_token ?? '');
      } else {
        logout();
      }
    });

    return () => subscription.unsubscribe();
  }, [setAuth, logout]);

  return (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
}
