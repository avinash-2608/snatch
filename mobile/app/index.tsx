import { useEffect } from 'react';
import { useRouter } from 'expo-router';
import { useAuthStore } from '@/lib/store';

export default function Index() {
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();

  useEffect(() => {
    if (isAuthenticated) router.replace('/(tabs)/feed');
    else router.replace('/(auth)/login');
  }, [isAuthenticated, router]);

  return null;
}
