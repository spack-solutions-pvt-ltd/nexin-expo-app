import { api, unwrap, type Envelope } from '@/core/api';
import { ENDPOINTS } from '@/core/endpoints';
import type { Tokens } from '@/core/session';

import { FLEET_LOGOUT_TIMEOUT_MS } from '../constants/fleet.constants';
import { toFleetUser, toDriverId, toFleetTokens } from '../mappers/fleet.mapper';
import type { FleetLoginDto, FleetUser, FleetUserDto } from '../types/fleet.types';

export const fleetApi = {
  login: async (fleetId: string, contact: string): Promise<string> => {
    const res = await api.post<Envelope<FleetLoginDto | null>>(ENDPOINTS.FLEET.LOGIN, {
      fleetId,
      contact,
    });
    return toDriverId(unwrap(res));
  },

  verifyOtp: async (otp: string): Promise<Tokens> => {
    const res = await api.post<unknown>(ENDPOINTS.FLEET.VERIFY_OTP, { otp });
    return toFleetTokens(res.data);
  },

  resendOtp: async (driverId: string): Promise<void> => {
    await api.post(ENDPOINTS.FLEET.RESEND_OTP, { driverId });
  },

  getDriver: async (): Promise<FleetUser> => {
    const res = await api.get<Envelope<FleetUserDto | null>>(ENDPOINTS.FLEET.DRIVER);
    const data = unwrap(res);
    if (!data) {
      throw new Error('Fleet user not found');
    }
    return toFleetUser(data);
  },

  // Runs after the session is cleared, so it sends the captured token.
  logout: async (accessToken: string | null): Promise<void> => {
    await api.get(ENDPOINTS.FLEET.LOGOUT, {
      authToken: accessToken,
      timeout: FLEET_LOGOUT_TIMEOUT_MS,
    });
  },
};
