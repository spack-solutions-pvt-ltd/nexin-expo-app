import { useCallback } from 'react';

import { useRequest } from '@/core/request';

import type { StationDetails } from '../types/stations.types';
import { fetchStation, peekStation } from '../utils/stationCache';

export const cachedDetails = (id: string): StationDetails | null => {
  const hit = peekStation(id);
  return hit?.full ? hit.station : null;
};

// `ids` comma-joined; a station that fails is left out, not the rest.
export const useStationsDetails = (ids: string) => {
  const load = useCallback(async () => {
    const list = ids ? ids.split(',') : [];
    const found = await Promise.all(
      list.map(id => cachedDetails(id) ?? fetchStation(id).catch(() => null)),
    );
    return Object.fromEntries(list.map((id, i) => [id, found[i]]));
  }, [ids]);
  const request = useRequest(load, { enabled: !!ids });

  return (id: string): StationDetails | null => request.data?.[id] ?? cachedDetails(id);
};
