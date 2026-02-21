'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';

export default function AdminHome() {
  const router = useRouter();
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        supabase.from('users').select('role').eq('id', session.user.id).single().then(({ data }) => {
          if ((data as { role?: string } | null)?.role === 'SUPER_ADMIN') router.replace('/panel');
          else router.replace('/auth/login');
        });
      } else router.replace('/auth/login');
    });
  }, [router]);
  return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--bg-base)' }}>
      <p className="text-[var(--text-muted)]">Redirecting...</p>
    </div>
  );
}
