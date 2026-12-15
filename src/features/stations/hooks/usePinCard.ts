import type { Coordinates, NearbyStation, StationPin } from '../types/stations.types';
import { distanceKm } from '../utils/geo';
import { peekStation } from '../utils/stationCache';
import { pinToCard, toStationCard } from '../utils/stationCard';

// No call on press: the card uses the pin, or details already cached; Station Details loads the rest.
export const usePinCard = (
  pin: StationPin | null,
  from: Coordinates | null,
): NearbyStation | null => {
  if (!pin) return null;

  const distance = from ? distanceKm(from, pin) : null;
  const cached = peekStation(pin.id);
  return cached?.full ? toStationCard(cached.station, distance) : pinToCard(pin, distance);
};
