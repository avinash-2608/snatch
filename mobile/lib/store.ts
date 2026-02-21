import { create } from 'zustand';

export interface User {
  id: string;
  email: string;
  name: string;
  role: string;
  tier: string;
  rewardPoints: number;
  radiusPref?: number;
  lat?: number;
  lng?: number;
}

interface AuthStore {
  user: User | null;
  session: unknown | null;
  isAuthenticated: boolean;
  setUser: (user: User | null) => void;
  setSession: (session: unknown | null) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthStore>((set) => ({
  user: null,
  session: null,
  isAuthenticated: false,
  setUser: (user) => set({ user, isAuthenticated: !!user }),
  setSession: (session) => set({ session }),
  logout: () => set({ user: null, session: null, isAuthenticated: false }),
}));
