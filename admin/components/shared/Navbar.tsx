'use client';

import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import toast from 'react-hot-toast';

export default function Navbar() {
  const router = useRouter();
  const handleLogout = async () => {
    await supabase.auth.signOut();
    toast.success('Logged out');
    router.push('/auth/login');
  };
  return (
    <nav className="fixed top-0 left-0 right-0 z-50 h-[72px] flex items-center justify-between px-6 border-b border-white/5" style={{ background: 'rgba(8,8,8,0.85)', backdropFilter: 'blur(16px)' }}>
      <span className="font-heading font-black text-lg text-[var(--brand-amber)]">GeoOffer Admin</span>
      <button onClick={handleLogout} className="text-sm text-white/60 hover:text-white transition-colors">
        Log out
      </button>
    </nav>
  );
}
