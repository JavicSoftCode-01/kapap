import { create } from 'zustand';
import { STORAGE_KEYS } from '../utils/constants';

// ─── Tipos ────────────────────────────────────────────────────────────────────

export interface User {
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

// ─── Helpers privados ─────────────────────────────────────────────────────────

/** Lee y parsea el usuario guardado en localStorage. */
const readStoredUser = (): User | null => {
  try {
    const stored = localStorage.getItem(STORAGE_KEYS.USER);
    return stored ? (JSON.parse(stored) as User) : null;
  } catch {
    return null;
  }
};

/** Persiste token y usuario en localStorage. */
const persistSession = (user: User, token: string): void => {
  localStorage.setItem(STORAGE_KEYS.TOKEN, token);
  localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
};

/** Elimina todos los datos de sesión del storage. */
const clearSession = (): void => {
  localStorage.removeItem(STORAGE_KEYS.TOKEN);
  localStorage.removeItem(STORAGE_KEYS.USER);
  sessionStorage.clear();
};

// ─── Estado inicial ───────────────────────────────────────────────────────────

const initialToken = localStorage.getItem(STORAGE_KEYS.TOKEN);
const initialUser = initialToken ? readStoredUser() : null;

// ─── Store ────────────────────────────────────────────────────────────────────

export const useAuthStore = create<AuthState>((set) => ({
  user: initialUser,
  token: initialToken,
  isAuthenticated: !!initialToken,

  /** Inicia sesión: persiste credenciales y actualiza el estado global. */
  setAuth: (user, token) => {
    persistSession(user, token);
    set({ user, token, isAuthenticated: true });
  },

  /**
   * Sincroniza el usuario (ej. tras editar perfil).
   * Si se provee token, también lo actualiza; si no, conserva el existente.
   */
  syncUser: (user, token) => {
    localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
    if (token) {
      localStorage.setItem(STORAGE_KEYS.TOKEN, token);
      set({ user, token, isAuthenticated: true });
    } else {
      set((state) => ({ user, token: state.token, isAuthenticated: true }));
    }
  },

  /** Cierra sesión: limpia storage y resetea el estado. */
  logout: () => {
    clearSession();
    set({ user: null, token: null, isAuthenticated: false });
  },
}));
