import type { Tokens } from '@/core/api';
import { rupeesToPaise } from '@/shared/utils/money';

import type { User, UserDto, VerifyResponseDto } from '../types/auth.types';

const str = (v: string | null | undefined): string | null => (v && v.trim() ? v.trim() : null);

export const toTokens = (dto: VerifyResponseDto): Tokens => {
  const accessToken = str(dto.userAccessToken) ?? str(dto.accessToken);
  const refreshToken = str(dto.userRefreshToken) ?? str(dto.refreshToken);
  if (!accessToken || !refreshToken) {
    throw new Error('Login response did not include tokens');
  }

  return { accessToken, refreshToken };
};

export const toUser = (dto: UserDto): User => ({
  id: String(dto.id),
  userId: str(dto.userId),
  firstName: str(dto.first_name) ?? '',
  lastName: str(dto.last_name) ?? '',
  email: str(dto.email),
  phone: str(dto.phone),
  isFirstLogin: dto.isFirstLogin === true,
  walletBalancePaise: rupeesToPaise(dto.wallet?.balance),
  isEmailVerified: dto.is_email_verified === true,
  isPhoneVerified: dto.is_phone_verified === true,
  gst: str(dto.gst),
});
