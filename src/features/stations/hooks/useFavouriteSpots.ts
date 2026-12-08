import { useCallback, useState } from 'react';

import { router } from 'expo-router';

import { getErrorMessage } from '@/core/api';
import { usePagedRequest, useRefocus } from '@/core/request';
import { useDebouncedValue } from '@/shared/utils/debounce';
import { toast } from '@/shared/utils/toast';

import { openStationDirections } from './useDirections';
import { useStationsDetails } from './useStationsDetails';
import { useUserLocation } from './useUserLocation';
import { FAVOURITES_PAGE_SIZE, stationsApi } from '../api/stations.api';
import {
  FAVOURITES_COPY,
  FAVOURITES_HREF,
  SEARCH_DEBOUNCE_MS,
} from '../constants/stations.constants';
import type { FavouriteStation } from '../types/stations.types';
import { toFavouriteCard } from '../utils/favourites';
import { distanceKm } from '../utils/geo';
import { hasMorePages } from '../utils/list';
import { prefetchStation, toStationSeed } from '../utils/stationCache';

const showLoadMoreError = () => toast.error(FAVOURITES_COPY.loadMoreError);

// Saved stations a page at a time with a debounced search. Coming back to the screen reloads
// the first page, so a station hearted on Station Details is already here. The heart removes a
// station at once and puts it back if the server says no.
export const useFavouriteSpots = () => {
  const [query, setQuery] = useState('');
  const search = useDebouncedValue(query.trim(), SEARCH_DEBOUNCE_MS);
  const [removed, setRemoved] = useState<string[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const { location } = useUserLocation();

  // Page 1 also counts as "more" when it came back full: some servers send no page count.
  const loadPage = useCallback(
    async (page: number) => {
      const result = await stationsApi.getFavourites(page, search);
      const hasMore =
        result.page < result.totalPages ||
        (page === 1 && hasMorePages(result.items.length, FAVOURITES_PAGE_SIZE));
      return { items: result.items, hasMore };
    },
    [search],
  );
  const list = usePagedRequest(loadPage, { onLoadMoreError: showLoadMoreError });
  const { reload: reloadPages } = list;

  const reload = useCallback(async () => {
    setRemoved([]);
    await reloadPages();
  }, [reloadPages]);

  useRefocus(reload);

  const stations = list.items
    .filter(station => !removed.includes(station.id))
    .map(station => ({
      ...station,
      distanceKm:
        location && station.coordinates ? distanceKm(location, station.coordinates) : null,
    }));
  // The favourites list has no power, price or connectors (#43): each station's details load
  // in the background (a viewed station comes from memory) and fill the cards in.
  const detailsOf = useStationsDetails(stations.map(station => station.id).join(','));
  const cards = stations.map(station => ({
    station,
    card: toFavouriteCard(station, detailsOf(station.id)),
  }));

  const remove = async (station: FavouriteStation) => {
    if (removed.includes(station.id)) return;

    setRemoved(current => [...current, station.id]);
    try {
      await stationsApi.setFavourite(station.id, false);
      toast.success(FAVOURITES_COPY.removed);
    } catch (error) {
      setRemoved(current => current.filter(id => id !== station.id));
      toast.error(getErrorMessage(error));
    }
  };

  const refresh = async () => {
    if (refreshing) return;

    setRefreshing(true);
    try {
      await reload();
    } finally {
      setRefreshing(false);
    }
  };

  return {
    query,
    setQuery,
    clearSearch: () => setQuery(''),
    searching: search.length > 0,
    stations,
    cards,
    loading: !list.loaded && list.loading,
    failed: !list.loaded && !list.loading && !!list.error,
    errorMessage: getErrorMessage(list.error),
    empty: list.loaded && stations.length === 0,
    loadingMore: list.loadingMore,
    loadMore: () => void list.loadMore(),
    refreshing,
    refresh: () => void refresh(),
    retry: list.retry,
    remove: (station: FavouriteStation) => void remove(station),
    open: (station: FavouriteStation) => {
      prefetchStation(station.id, toStationSeed(station));
      router.push({ pathname: '/(app)/station/[stationId]', params: { stationId: station.id } });
    },
    directions: (station: FavouriteStation) => {
      if (station.coordinates) openStationDirections(station.coordinates);
    },
    findStations: () => router.navigate(FAVOURITES_HREF.map),
  };
};
