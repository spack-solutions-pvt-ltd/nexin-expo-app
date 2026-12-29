import { api, unwrap, type Envelope, type Tokens } from '@/core/api';
import { brand } from '@/core/config';
import { ENDPOINTS } from '@/core/endpoints';

import { LOGOUT_TIMEOUT_MS } from '../constants/auth.constants';
import { toTokens, toUser } from '../mappers/auth.mapper';
import type { User, UserDto, VerifyResponseDto } from '../types/auth.types';

export const authApi = {
  requestOtp: async (contact: string): Promise<void> => {
    await api.post(ENDPOINTS.AUTH.LOGIN, { contact });
  },

  verifyOtp: async (otp: string): Promise<Tokens> => {
    const res = await api.post<VerifyResponseDto>(ENDPOINTS.AUTH.VERIFY, {
      otp,
      appName: brand.apiAppName,
    });
    return toTokens(res.data);
  },

  getUser: async (): Promise<User> => {
    const res = await api.get<Envelope<{ user: UserDto }>>(ENDPOINTS.AUTH.USER);
    return toUser(unwrap(res).user);
  },

  registerPushToken: async (fcmToken: string): Promise<void> => {
    await api.put(ENDPOINTS.AUTH.FCM, { fcmToken });
  },

  // Runs after the session is cleared, so it sends the captured token.
  logout: async (accessToken: string | null): Promise<void> => {
    await api.post(ENDPOINTS.AUTH.LOGOUT, undefined, {
      authToken: accessToken,
      timeout: LOGOUT_TIMEOUT_MS,
    });
  },
};
