import { useState } from 'react';

import { STATION_META_PREVIEW } from '../constants/stations.constants';
import type { NearbyStation } from '../types/stations.types';
import { previewMeta, stationMeta, type StationMeta } from '../utils/meta';

// Taken on mount; a card left open reads a little stale, which is fine.
export const useStationMeta = (
  station: Pick<NearbyStation, 'id' | 'lastUsedAt' | 'open24x7'>,
): StationMeta | null => {
  const [now] = useState(() => Date.now());
  return stationMeta(STATION_META_PREVIEW ? previewMeta(station, now) : station, now);
};
