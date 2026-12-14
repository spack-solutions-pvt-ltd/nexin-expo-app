import { useCallback } from 'react';

import { useRequest } from '@/core/request';

import type { Coordinates, NearbyStation, StationPin } from '../types/stations.types';
import { distanceKm } from '../utils/geo';
import { fetchStation, peekStation } from '../utils/stationCache';
import { pinToCard, toStationCard } from '../utils/stationCard';

// A pin outside the nearby list: its card shows at once from the pin, then fills in from details.
export const usePinCard = (
  pin: StationPin | null,
  from: Coordinates | null,
): NearbyStation | null => {
  const id = pin?.id ?? null;

  const load = useCallback(async () => {
    if (!id) return null;
    const cached = peekStation(id);
    return cached?.full ? cached.station : fetchStation(id);
  }, [id]);
  const request = useRequest(load, { enabled: id !== null });

  if (!pin) return null;

  const distance = from ? distanceKm(from, pin) : null;
  const details = request.data?.id === pin.id ? request.data : null;
  return details ? toStationCard(details, distance) : pinToCard(pin, distance);
};
