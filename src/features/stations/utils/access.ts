import type { StationAccessType } from '../types/stations.types';

// "Public" / "private " / "PRIVATE" all count; anything else shows no badge.
export function toStationAccess(raw: string | null | undefined): StationAccessType | null {
  const value = raw?.trim().toLowerCase();
  if (value === 'public' || value === 'private') return value;
  return null;
}
