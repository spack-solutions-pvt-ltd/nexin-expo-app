import { api, toPage, unwrap, type Envelope, type Page } from '@/core/api';
import { ENDPOINTS } from '@/core/endpoints';
import { log } from '@/core/log';

import {
  toStationPin,
  toNearbyStation,
  toStationDetails,
  toFavouriteIds,
  isPresent,
  toFavouriteStation,
} from '../mappers/stations.mapper';
import type {
  Coordinates,
  FavouriteDto,
  FavouriteStation,
  NearbyStation,
  NearbyStationDto,
  StationDetails,
  StationDetailsDto,
  StationFilters,
  StationPin,
  StationPinDto,
  StationSearchQuery,
} from '../types/stations.types';
import { toFilterParams } from '../utils/filters';

// The old app's window for marking hearts.
const FAVOURITES_WINDOW = 100;
export const FAVOURITES_PAGE_SIZE = 10;

export const stationsApi = {
  // TODO(backend): accept map bounds so we stop loading every station at once.
  getLocations: async (filters: StationFilters): Promise<StationPin[]> => {
    const res = await api.get<Envelope<StationPinDto[] | null>>(ENDPOINTS.STATIONS.LOCATIONS, {
      params: toFilterParams(filters),
    });
    return (unwrap(res) ?? []).map(toStationPin).filter(isPresent);
  },

  getNearby: async (
    center: Coordinates,
    filters: StationFilters,
    limit: number,
  ): Promise<NearbyStation[]> => {
    const res = await api.get<Envelope<NearbyStationDto[] | null>>(ENDPOINTS.STATIONS.LIST, {
      params: {
        latitude: center.latitude,
        longitude: center.longitude,
        limit,
        page: 1,
        ...toFilterParams(filters),
      },
    });
    return (unwrap(res) ?? []).map(toNearbyStation).filter(isPresent);
  },

  searchStations: async ({
    center,
    search,
    page,
    limit,
    signal,
  }: StationSearchQuery): Promise<NearbyStation[]> => {
    const res = await api.get<Envelope<NearbyStationDto[] | null>>(ENDPOINTS.STATIONS.LIST, {
      params: {
        latitude: center.latitude,
        longitude: center.longitude,
        limit,
        page,
        ...(search ? { search } : {}),
      },
      signal,
    });
    log.info(`station search raw response\n${JSON.stringify(res.data, null, 2)}`);
    return (unwrap(res) ?? []).map(toNearbyStation).filter(isPresent);
  },

  getDetails: async (stationId: string): Promise<StationDetails> => {
    const res = await api.get<Envelope<StationDetailsDto>>(ENDPOINTS.STATIONS.DETAILS(stationId));
    return toStationDetails(unwrap(res));
  },

  getFavouriteIds: async (): Promise<string[]> => {
    const res = await api.get<Envelope<FavouriteDto[] | null>>(ENDPOINTS.STATIONS.FAVOURITES, {
      params: { page: 1, limit: FAVOURITES_WINDOW },
    });
    return toFavouriteIds(unwrap(res) ?? []);
  },

  getFavourites: async (page: number, search: string): Promise<Page<FavouriteStation>> => {
    const res = await api.get<Envelope<FavouriteDto[] | null>>(ENDPOINTS.STATIONS.FAVOURITES, {
      params: { page, limit: FAVOURITES_PAGE_SIZE, ...(search ? { search } : {}) },
    });
    const result = toPage(res);
    return {
      ...result,
      items: result.items.map(toFavouriteStation).filter((s): s is FavouriteStation => s !== null),
    };
  },

  // The new state, not a toggle (the old app always sent false).
  setFavourite: async (stationId: string, isFavourite: boolean): Promise<void> => {
    await api.post(ENDPOINTS.STATIONS.FAVOURITE(stationId), { isFavourite });
  },
};
