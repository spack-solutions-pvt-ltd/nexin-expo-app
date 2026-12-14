import { useState } from 'react';

import type { NearbyStation } from '../types/stations.types';
import { stationMeta, type StationMeta } from '../utils/meta';

// Taken on mount; a card left open reads a little stale, which is fine.
export const useStationMeta = (
  station: Pick<NearbyStation, 'lastUsedAt' | 'open24x7'>,
): StationMeta | null => {
  const [now] = useState(() => Date.now());
  return stationMeta(station, now);
};
