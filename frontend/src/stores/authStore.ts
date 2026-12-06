import { create } from 'zustand';
import { User } from '../types';
import { api } from '../services/api';

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (identifier: string, password: string) => Promise<void>;
  logout: () => void;
  initAuth: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: localStorage.getItem('innova_access_token'),
  isAuthenticated: !!localStorage.getItem('innova_access_token'),
  isLoading: true,

  initAuth: async () => {
    const token = localStorage.getItem('innova_access_token');
    if (!token) {
      set({ user: null, isAuthenticated: false, isLoading: false });
      return;
    }
    try {
      const res = await api.get('/auth/me');
      set({ user: res.data, isAuthenticated: true, isLoading: false });
    } catch {
      localStorage.removeItem('innova_access_token');
      localStorage.removeItem('innova_user');
      set({ user: null, isAuthenticated: false, isLoading: false, token: null });
    }
  },

  login: async (identifier: string, password: string) => {
    const res = await api.post('/auth/login', {
      username_or_email: identifier,
      password: password,
    });
    const { access_token, user } = res.data;
    localStorage.setItem('innova_access_token', access_token);
    localStorage.setItem('innova_user', JSON.stringify(user));
    set({ user, token: access_token, isAuthenticated: true });
  },

  logout: () => {
    localStorage.removeItem('innova_access_token');
    localStorage.removeItem('innova_user');
    set({ user: null, token: null, isAuthenticated: false });
    window.location.hash = '#/login';
  },
}));

