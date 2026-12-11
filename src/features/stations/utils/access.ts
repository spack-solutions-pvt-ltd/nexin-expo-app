import type { StationAccessType } from '../types/stations.types';

// Theme text colours, so the badge and the status guide always agree.
export const ACCESS_INK = {
  public: 'successText',
  private: 'accentText',
} as const satisfies Record<StationAccessType, string>;

// "Public" / "private " / "PRIVATE" all count; anything else shows no badge.
export function toStationAccess(raw: string | null | undefined): StationAccessType | null {
  const value = raw?.trim().toLowerCase();
  if (value === 'public' || value === 'private') return value;
  return null;
}
