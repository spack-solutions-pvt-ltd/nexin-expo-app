import { useCallback, useEffect, useMemo, useRef } from 'react';

import { useRefocus, useRequest } from '@/core/request';
import { toast } from '@/shared/utils/toast';

import { stationsApi } from '../api/stations.api';
import { ERROR_TOAST_COOLDOWN_MS, MAP_COPY, NEARBY_LIMIT } from '../constants/stations.constants';
import type { Coordinates, StationFilters } from '../types/stations.types';
import { filterPins, matchesFilters } from '../utils/filters';
import { withNearbyStatus } from '../utils/status';

// `enabled` is false until there is a real location; pins load anyway.
export const useMapStations = (center: Coordinates, filters: StationFilters, enabled = true) => {
  const { latitude, longitude } = center;

  const loadPins = useCallback(() => stationsApi.getLocations(filters), [filters]);
  const loadNearby = useCallback(
    () => stationsApi.getNearby({ latitude, longitude }, filters, NEARBY_LIMIT),
    [latitude, longitude, filters],
  );

  const pins = useRequest(loadPins);
  const nearby = useRequest(loadNearby, { enabled });

  const failed = Boolean(pins.error || nearby.error);
  const lastToastAt = useRef(0);

  useEffect(() => {
    if (!failed) return;

    const now = Date.now();
    if (now - lastToastAt.current < ERROR_TOAST_COOLDOWN_MS) return;

    lastToastAt.current = now;
    toast.error(MAP_COPY.loadError);
  }, [failed]);

  const { refetch: refetchPins } = pins;
  const { refetch: refetchNearby } = nearby;

  const retry = useCallback(async () => {
    await Promise.all([refetchPins(), enabled ? refetchNearby() : undefined]);
  }, [refetchPins, refetchNearby, enabled]);

  useRefocus(() => {
    void refetchPins();
    if (enabled) void refetchNearby();
  });

  const nearbyList = useMemo(
    () => (nearby.data ?? []).filter(station => matchesFilters(station, filters)),
    [nearby.data, filters],
  );
  const pinList = useMemo(
    () => withNearbyStatus(filterPins(pins.data ?? [], nearby.data ?? [], filters), nearbyList),
    [pins.data, nearby.data, nearbyList, filters],
  );

  return {
    pins: pinList,
    nearby: nearbyList,
    // A reload keeps the stations on screen.
    loadingNearby: !enabled || (nearby.loading && !nearby.data),
    fetching: pins.loading || (enabled && nearby.loading),
    failed,
    retry,
  };
};
