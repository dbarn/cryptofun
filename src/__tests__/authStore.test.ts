import { act } from '@testing-library/react-native';

import * as api from '../api/client';
import * as storage from '../storage/secureStorage';
import { useAuthStore } from '../store/authStore';

jest.mock('../api/client', () => ({
  login: jest.fn(),
  refreshSession: jest.fn(),
}));

jest.mock('../storage/secureStorage', () => ({
  getToken: jest.fn().mockResolvedValue(null),
  saveToken: jest.fn().mockResolvedValue(undefined),
  removeToken: jest.fn().mockResolvedValue(undefined),
}));

const loginMock = api.login as jest.MockedFunction<typeof api.login>;
const getTokenMock = storage.getToken as jest.MockedFunction<typeof storage.getToken>;
const saveTokenMock = storage.saveToken as jest.MockedFunction<typeof storage.saveToken>;

describe('authStore', () => {
  beforeEach(() => {
    useAuthStore.setState({
      token: null,
      user: null,
      status: 'idle',
      error: undefined,
      hydrated: false,
    });
    jest.clearAllMocks();
  });

  it('logs in and stores token', async () => {
    loginMock.mockResolvedValue({
      token: 'token-123',
      user: { id: '1', name: 'Investor', email: 'investor@example.com' },
    });

    await act(async () => {
      await useAuthStore.getState().login({ email: 'investor@example.com', password: 'password' });
    });

    const state = useAuthStore.getState();
    expect(state.token).toBe('token-123');
    expect(state.user?.email).toBe('investor@example.com');
    expect(state.status).toBe('authenticated');
    expect(saveTokenMock).toHaveBeenCalledWith('token-123');
  });

  it('handles login failure gracefully', async () => {
    loginMock.mockRejectedValue(new Error('Invalid credentials'));

    await act(async () => {
      await expect(
        useAuthStore.getState().login({ email: 'bad@example.com', password: 'wrong' }),
      ).rejects.toThrow('Invalid credentials');
    });

    const state = useAuthStore.getState();
    expect(state.status).toBe('error');
    expect(state.error).toBe('Invalid credentials');
  });

  it('hydrates existing token on initialize', async () => {
    getTokenMock.mockResolvedValueOnce('persisted-token');

    await act(async () => {
      await useAuthStore.getState().initialize();
    });

    const state = useAuthStore.getState();
    expect(state.hydrated).toBe(true);
    expect(state.token).toBe('persisted-token');
    expect(state.status).toBe('authenticated');
  });
});
