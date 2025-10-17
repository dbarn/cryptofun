import { create } from 'zustand';

import { login as loginApi, refreshSession } from '../api/client';
import { getToken, removeToken, saveToken } from '../storage/secureStorage';
import { AuthCredentials, UserProfile } from '../types';

export type AuthStatus = 'idle' | 'loading' | 'authenticated' | 'error';

type AuthState = {
  token: string | null;
  user: UserProfile | null;
  status: AuthStatus;
  error?: string;
  hydrated: boolean;
  initialize: () => Promise<void>;
  login: (credentials: AuthCredentials) => Promise<void>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
};

export const useAuthStore = create<AuthState>((set, get) => ({
  token: null,
  user: null,
  status: 'idle',
  hydrated: false,
  error: undefined,
  initialize: async () => {
    try {
      const storedToken = await getToken();
      if (storedToken) {
        set({ token: storedToken, status: 'authenticated', hydrated: true, error: undefined });
      } else {
        set({ hydrated: true, status: 'idle', error: undefined });
      }
    } catch (error) {
      set({ hydrated: true, status: 'error', error: getMessage(error) });
    }
  },
  login: async (credentials: AuthCredentials) => {
    set({ status: 'loading', error: undefined });
    try {
      const { token, user } = await loginApi(credentials);
      await saveToken(token);
      set({ token, user, status: 'authenticated', error: undefined });
    } catch (error) {
      set({ status: 'error', error: getMessage(error) });
      throw error;
    }
  },
  logout: async () => {
    await removeToken();
    set({ token: null, user: null, status: 'idle', error: undefined });
  },
  refresh: async () => {
    const token = get().token;
    if (!token) {
      return;
    }

    try {
      const response = await refreshSession(token);
      await saveToken(response.token);
      set({ token: response.token, status: 'authenticated', error: undefined });
    } catch (error) {
      await removeToken();
      set({ token: null, user: null, status: 'error', error: getMessage(error) });
    }
  },
}));

function getMessage(error: unknown): string {
  if (typeof error === 'string') {
    return error;
  }
  if (error && typeof error === 'object' && 'message' in error) {
    return String((error as { message: unknown }).message);
  }
  return 'Something went wrong';
}
