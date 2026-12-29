import { api, unwrap, type Envelope } from '@/core/api';
import { ENDPOINTS } from '@/core/endpoints';

import { toProfileStats } from '../mappers/profile.mapper';
import type { ProfileChangesDto, ProfileDto, ProfileStats } from '../types/profile.types';

export const profileApi = {
  getStats: async (): Promise<ProfileStats> => {
    const res = await api.get<Envelope<ProfileDto>>(ENDPOINTS.PROFILE.GET);
    return toProfileStats(unwrap(res)?.stats);
  },

  update: async (changes: ProfileChangesDto): Promise<void> => {
    await api.put(ENDPOINTS.PROFILE.UPDATE, changes);
  },

  sendOtp: async (contact: string): Promise<void> => {
    await api.post(ENDPOINTS.PROFILE.SEND_OTP, { contact });
  },

  verifyOtp: async (contact: string, otp: string): Promise<void> => {
    await api.post(ENDPOINTS.PROFILE.VERIFY_OTP, { contact, otp });
  },

  // TODO(backend): unconfirmed endpoint and OTP re-check (OPEN_QUESTIONS #19).
  deleteAccount: async (): Promise<void> => {
    await api.delete(ENDPOINTS.PROFILE.DELETE);
  },
};
