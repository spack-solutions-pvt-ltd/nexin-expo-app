import type { ProfileStats, ProfileStatsDto } from '../types/profile.types';

const count = (value: number | string | null | undefined): number | null => {
  if (value === null || value === undefined || value === '') return null;
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : null;
};

export const toProfileStats = (dto: ProfileStatsDto | null | undefined): ProfileStats => ({
  vehicles: count(dto?.totalVehicles),
  sessions: count(dto?.totalChargingSessions),
  favourites: count(dto?.totalFavourites),
});
