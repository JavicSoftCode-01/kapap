import { create } from 'zustand';

interface User {
  id: number;
  username: string;
  rol: string;
}

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  setAuth: (user: User, token: string) => void;
  syncUser: (user: User, token?: string) => void;
  logout: () => void;
}

const getInitialUser = (): User | null => {
  try {
    const stored = localStorage.getItem('kapack_user');
    return stored ? JSON.parse(stored) : null;
  } catch {
    return null;
  }
};

const getInitialToken = (): string | null => {
  return localStorage.getItem('token');
};

const initialToken = getInitialToken();
const initialUser = getInitialUser();

export const useAuthStore = create<AuthState>((set) => ({
  user: initialToken ? initialUser : null,
  token: initialToken,
  isAuthenticated: !!initialToken,
  setAuth: (user, token) => {
    localStorage.setItem('token', token);
    localStorage.setItem('kapack_user', JSON.stringify(user));
    set({ user, token, isAuthenticated: true });
  },
  syncUser: (user, token) => {
    localStorage.setItem('kapack_user', JSON.stringify(user));
    if (token) {
      localStorage.setItem('token', token);
      set({ user, token, isAuthenticated: true });
    } else {
      set((state) => ({ user, token: state.token, isAuthenticated: true }));
    }
  },
  logout: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('kapack_user');
    sessionStorage.clear();
    set({ user: null, token: null, isAuthenticated: false });
  },
}));
