import { useCallback, useEffect, useRef, useState } from 'react';

import { router } from 'expo-router';
import type MapView from 'react-native-maps';
import type { MapPressEvent } from 'react-native-maps';

import { brand } from '@/core/config';
import { haptics } from '@/shared/utils/haptics';

import { openStationDirections } from './useDirections';
import { useMapClusters } from './useMapClusters';
import { useMapStations } from './useMapStations';
import { useStationFilters } from './useStationFilters';
import { useUserLocation } from './useUserLocation';
import { MAP_COPY, MY_LOCATION_ZOOM_DELTA, STATIONS_HREF } from '../constants/stations.constants';
import type { Coordinates, MapRegion, StationFilters, StationPin } from '../types/stations.types';
import { countActiveFilters } from '../utils/filters';
import { distanceKm, regionAround } from '../utils/geo';
import { peekStation, prefetchStation, toStationSeed } from '../utils/stationCache';
import { pinToCard, toStationCard } from '../utils/stationCard';

const { lat, lng, latDelta, lngDelta } = brand.defaultRegion;

export const DEFAULT_REGION: MapRegion = {
  latitude: lat,
  longitude: lng,
  latitudeDelta: latDelta,
  longitudeDelta: lngDelta,
};

const PAN_DURATION_MS = 350;
// How long the map waits for a first fix before opening on the brand's region.
export const LOCATION_WAIT_MS = 4000;

const pinCardFor = (pin: StationPin | null, from: Coordinates | null) => {
  if (!pin) return null;
  const distance = from ? distanceKm(from, pin) : null;
  const cached = peekStation(pin.id);
  return cached?.full ? toStationCard(cached.station, distance) : pinToCard(pin, distance);
};

export const useMapScreen = () => {
  const mapRef = useRef<MapView>(null);
  const latestRegion = useRef(DEFAULT_REGION);
  const centeredOnUser = useRef(false);

  const filters = useStationFilters(s => s.filters);
  const applyFilters = useStationFilters(s => s.apply);
  const clearFilters = useStationFilters(s => s.clear);

  const { location, locating, locate, permission, readFailed } = useUserLocation();
  const center: Coordinates = location ?? DEFAULT_REGION;
  const [gaveUp, setGaveUp] = useState(false);
  // The map stops waiting once it knows where the user is (or that it can't).
  const locationOff = !location && (permission === 'off' || readFailed);
  const located = location !== null || locationOff || gaveUp;

  useEffect(() => {
    const timer = setTimeout(() => setGaveUp(true), LOCATION_WAIT_MS);
    return () => clearTimeout(timer);
  }, []);

  // The default region only places the map; nearby stations need a real location.
  const stations = useMapStations(center, filters, location !== null);
  const clusters = useMapClusters(stations.pins, DEFAULT_REGION);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [pressedPin, setPressedPin] = useState<StationPin | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [mapReady, setMapReady] = useState(false);

  // A pin outside the nearby list shows its own data, or cached details; no call on press.
  const pinCard = pinCardFor(pressedPin, location);

  const initialRegion = { ...DEFAULT_REGION, ...location };

  const panTo = useCallback((point: Coordinates, delta?: number) => {
    const { latitudeDelta, longitudeDelta } = latestRegion.current;
    const region = delta ? regionAround(point, delta) : { ...point, latitudeDelta, longitudeDelta };

    mapRef.current?.animateToRegion(region, PAN_DURATION_MS);
  }, []);

  // A late fix moves the map once, unless the user moved it; wait until the map is ready.
  useEffect(() => {
    if (!mapReady || !location || centeredOnUser.current) return;
    centeredOnUser.current = true;
    panTo(location);
  }, [mapReady, location, panTo]);

  const onRegionChangeComplete = (region: MapRegion) => {
    latestRegion.current = region;
    clusters.onRegionSettled(region);
  };

  const onPinPress = (pin: StationPin) => {
    haptics.selection();
    setSelectedId(pin.id);
    const nearbyCard = stations.nearby.find(station => station.id === pin.id);
    setPressedPin(nearbyCard ? null : pin);
  };

  const onClusterPress = (clusterId: number, coordinate: Coordinates) => {
    mapRef.current?.animateToRegion(
      clusters.expansionRegion(clusterId, coordinate),
      PAN_DURATION_MS,
    );
  };

  const onMapPress = (event: MapPressEvent) => {
    if (event.nativeEvent.action === 'marker-press') return;
    setPressedPin(null);
    setSelectedId(null);
  };

  const onLocate = async () => {
    // The tap moves the map itself; two moves at once make it jolt.
    if (mapReady) centeredOnUser.current = true;
    const position = await locate();
    if (position) panTo(position, MY_LOCATION_ZOOM_DELTA);
  };

  const onApplyFilters = (next: StationFilters) => {
    applyFilters(next);
    setFiltersOpen(false);
  };

  const onClearFilters = () => {
    clearFilters();
    setFiltersOpen(false);
  };

  return {
    mapRef,
    // Read once on mount, so a later fix doesn't move the map.
    initialRegion,
    located,
    loadingLabel: !located
      ? MAP_COPY.locatingYou
      : stations.fetching
        ? MAP_COPY.loadingStations
        : null,
    mapItems: clusters.items,
    nearby: stations.nearby,
    locationOff,
    loadingNearby: !locationOff && stations.loadingNearby,
    failed: stations.failed,
    retry: stations.retry,
    selectedId,
    selectedStation: stations.nearby.find(station => station.id === selectedId) ?? pinCard,
    clearSelection: () => {
      setSelectedId(null);
      setPressedPin(null);
    },
    locating,
    showUserDot: location !== null,
    filters,
    filtersOpen,
    activeFilterCount: countActiveFilters(filters),
    onMapReady: () => {
      if (location) centeredOnUser.current = true;
      latestRegion.current = initialRegion;
      setMapReady(true);
    },
    onRegionChangeComplete,
    onMapTouch: () => {
      centeredOnUser.current = true;
    },
    onPinPress,
    onClusterPress,
    onMapPress,
    onLocate,
    openFilters: () => setFiltersOpen(true),
    closeFilters: () => setFiltersOpen(false),
    onApplyFilters,
    onClearFilters,
    openStation: (stationId: string) => {
      const nearbyCard = stations.nearby.find(station => station.id === stationId);
      const card = nearbyCard ?? (pinCard?.id === stationId ? pinCard : undefined);
      prefetchStation(stationId, card ? toStationSeed(card) : null);
      router.push({ pathname: '/(app)/station/[stationId]', params: { stationId } });
    },
    openStationList: () => router.navigate(STATIONS_HREF.list),
    openSearch: () => router.navigate(STATIONS_HREF.search),
    openDirections: openStationDirections,
  };
};
