import { brand } from '@/core/config';
import { rupeesToPaise } from '@/shared/utils/money';

import type {
  Charger,
  Connector,
  ConnectorGroups,
  FavouriteDto,
  FavouriteStation,
  NearbyStation,
  NearbyStationDto,
  StationDetails,
  StationDetailsDto,
  StationMetaDto,
  StationPin,
  StationPinDto,
} from '../types/stations.types';
import { toStationAccess } from '../utils/access';
import { freeConnectors, toConnectorStatus } from '../utils/connector';
import { readLastUsed, readOpen24x7 } from '../utils/meta';
import { parseOpeningTimes } from '../utils/openingHours';
import { liveStationStatus, toStationStatus, withFreeCount } from '../utils/status';

type NumberLike = number | string | null | undefined;

const toNumber = (value: NumberLike): number | null => {
  if (value === null || value === undefined || value === '') return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
};

const readOpeningHours = (dto: StationMetaDto) =>
  parseOpeningTimes(dto.openingTimes, (dto.timeZone ?? dto.time_zone)?.trim() || brand.timeZone);

const joinAddress = (...parts: (string | null | undefined)[]) =>
  parts
    .map(part => part?.trim())
    .filter(Boolean)
    .join(', ');

const splitList = (value: string | null | undefined) =>
  (value ?? '')
    .split(',')
    .map(item => item.trim())
    .filter(Boolean);

export const toStationPin = (dto: StationPinDto): StationPin | null => {
  const latitude = toNumber(dto.stationLocation?.latitude);
  const longitude = toNumber(dto.stationLocation?.longitude);
  if (latitude === null || longitude === null) return null;

  return {
    id: String(dto.id),
    name: dto.name?.trim() || '—',
    address: joinAddress(dto.stationLocation?.address, dto.stationLocation?.city),
    latitude,
    longitude,
    status: toStationStatus(dto.status ?? dto.stationStatus),
    access: toStationAccess(dto.stationType),
    availableConnectors: toNumber(dto.availableConnectors),
    totalConnectors: toNumber(dto.totalConnectors),
  };
};

const toCount = (value: NumberLike) => {
  const n = toNumber(value);
  return n === null ? null : Math.max(0, Math.round(n));
};

export const toConnectorGroups = (dto: NearbyStationDto): ConnectorGroups | null => {
  const availableFinish = toCount(dto.availableFinishConnectors);
  const chargingPreparing = toCount(dto.chargingPreparingConnectors);
  const suspended = toCount(dto.suspendedConnectors);
  const unavailableFaulted = toCount(dto.unavailableFaultedConnectors);
  if (
    availableFinish === null ||
    chargingPreparing === null ||
    suspended === null ||
    unavailableFaulted === null
  ) {
    return null;
  }
  return { availableFinish, chargingPreparing, suspended, unavailableFaulted };
};

export const toNearbyStation = (dto: NearbyStationDto): NearbyStation | null => {
  const location = dto.stationLocation;
  const latitude = toNumber(location?.latitude);
  const longitude = toNumber(location?.longitude);
  if (latitude === null || longitude === null) return null;

  const price = toNumber(dto.minStartingPrice);
  const availableConnectors = toNumber(dto.availableConnectors);

  return {
    id: String(dto.id),
    name: dto.name?.trim() || '—',
    address: joinAddress(location?.address, location?.city),
    latitude,
    longitude,
    distanceKm: toNumber(dto.distance),
    access: toStationAccess(dto.stationType),
    availableConnectors,
    totalConnectors: toNumber(dto.totalConnectors),
    connectorGroups: toConnectorGroups(dto),
    connectorTypes: splitList(dto.connectorTypes),
    maxPowerKw: toNumber(dto.maxPowerOutput),
    pricePerKwhPaise: price === null ? null : rupeesToPaise(price),
    // As the API sends it, except "Available" with 0 free connectors.
    status: withFreeCount(toStationStatus(dto.status ?? dto.stationStatus), availableConnectors),
    lastUsedAt: readLastUsed(dto),
    open24x7: readOpen24x7(dto),
    openingHours: readOpeningHours(dto),
  };
};

type ChargerDto = NonNullable<StationDetailsDto['chargers']>[number];
type ConnectorDto = NonNullable<ChargerDto['connectors']>[number];

const text = (value: string | null | undefined) => value?.trim() || null;

const webUrl = (value: string | null | undefined) => {
  const url = text(value);
  return url && /^https?:\/\/\S+$/i.test(url) ? url : null;
};

const toConnector = (dto: ConnectorDto, index: number): Connector => ({
  id: String(dto.id ?? index),
  connectorId: String(dto.connectorId ?? index + 1),
  portType: text(dto.portType),
  ...toConnectorStatus(dto.status),
  socPercent: toNumber(dto.currentSoc),
  minutesToFull: toNumber(dto.estimatedFullChargeMinutes),
  minutesToSessionEnd: toNumber(dto.estimatedSessionCompletionMinutes),
});

// A charger without a tariff crashed the old mapper; now it just has no price.
const toCharger = (dto: ChargerDto, index: number): Charger => {
  const price = toNumber(dto.tariff?.[0]?.price);

  return {
    id: String(dto.id ?? index),
    chargerId: text(dto.chargerId) ?? String(dto.id ?? index + 1),
    capacityKw: toNumber(dto.capacity),
    powerType: text(dto.powerType)?.toUpperCase() ?? null,
    pricePerKwhPaise: price === null ? null : rupeesToPaise(price),
    connectors: (dto.connectors ?? []).map(toConnector),
  };
};

export const toStationDetails = (dto: StationDetailsDto): StationDetails => {
  const location = dto.stationLocation;
  const chargers = (dto.chargers ?? []).map(toCharger);
  const free = chargers.reduce((sum, charger) => sum + freeConnectors(charger), 0);
  const rawStatus = text(dto.status ?? dto.stationStatus) ?? '';
  const total = chargers.reduce((sum, charger) => sum + charger.connectors.length, 0);
  // Only a station that lists its connectors can be judged by them.
  const status = withFreeCount(liveStationStatus(rawStatus, free), total ? free : null);

  return {
    id: String(dto.id),
    name: dto.name?.trim() || '—',
    address: joinAddress(location?.address, location?.city),
    latitude: toNumber(location?.latitude) ?? 0,
    longitude: toNumber(location?.longitude) ?? 0,
    status,
    // Blank shows the status's own label instead of the server's outdated text.
    rawStatus: status === toStationStatus(rawStatus) ? rawStatus : '',
    phone: text(dto.helpNumber),
    accessType: text(dto.stationType),
    access: toStationAccess(dto.stationType),
    amenities: (dto.amenities ?? []).map(item => text(item.name)).filter(isPresent),
    imageUrls: (dto.stationMedia ?? []).map(media => webUrl(media.url)).filter(isPresent),
    chargers,
    lastUsedAt: readLastUsed(dto),
    open24x7: readOpen24x7(dto),
    openingHours: readOpeningHours(dto),
  };
};

export const toFavouriteIds = (dtos: FavouriteDto[]): string[] =>
  dtos.map(dto => (dto.stationId == null ? null : String(dto.stationId))).filter(isPresent);

export function isPresent<T>(value: T | null): value is T {
  return value !== null;
}

const coord = (v: number | string | null | undefined): number | null => {
  const n = typeof v === 'string' ? Number(v) : v;
  return typeof n === 'number' && Number.isFinite(n) ? n : null;
};

// Without repeats: "Kakinada, Kakinada" reads once.
const placeLine = (parts: (string | null | undefined)[]): string => {
  const seen = new Set<string>();
  return parts
    .map(part => part?.trim())
    .filter((part): part is string => {
      if (!part || seen.has(part.toLowerCase())) return false;
      seen.add(part.toLowerCase());
      return true;
    })
    .join(', ');
};

export const toFavouriteStation = (dto: FavouriteDto): FavouriteStation | null => {
  if (dto.stationId == null) return null;
  const place = dto.station?.stationLocation;
  const latitude = coord(place?.latitude);
  const longitude = coord(place?.longitude);
  const rawStatus = dto.station?.status?.trim() ?? '';
  return {
    id: String(dto.stationId),
    name: dto.station?.name?.trim() ?? '',
    address: placeLine([place?.address, place?.city, place?.state]),
    status: toStationStatus(rawStatus),
    rawStatus,
    stationType: dto.station?.stationType?.trim() || null,
    coordinates: latitude !== null && longitude !== null ? { latitude, longitude } : null,
    distanceKm: null,
  };
};
