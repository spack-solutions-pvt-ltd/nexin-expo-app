import { readTokens } from '@/core/api';
import type { Tokens } from '@/core/session';

import type { FleetLoginDto, FleetUser, FleetUserDto } from '../types/fleet.types';

const str = (v: string | null | undefined): string | null => (v && v.trim() ? v.trim() : null);

export const toFleetUser = (dto: FleetUserDto): FleetUser => ({
  id: String(dto.id),
  fleetId: dto.fleetId == null ? null : String(dto.fleetId),
  name: str(dto.name) ?? '',
  phone: str(dto.phone),
  email: str(dto.email),
  driverId: str(dto.drId),
});

export const toDriverId = (dto: FleetLoginDto | null | undefined): string => {
  const id = dto?.driverId == null ? '' : String(dto.driverId).trim();
  if (!id) {
    throw new Error('Fleet login response did not include a driver id');
  }
  return id;
};

export const toFleetTokens = (body: unknown): Tokens => {
  const tokens = readTokens(body);
  if (!tokens) {
    throw new Error('Fleet verify response did not include tokens');
  }
  return tokens;
};
