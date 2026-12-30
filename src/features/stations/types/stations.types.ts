import type { ConnectorType } from '@/shared/components';

import type { ConnectorState } from '@brand/schema';

type NumberLike = number | string | null | undefined;

// openingTimes arrives on the list and details; the other 24/7 fields are a guess (#47).
export type StationMetaDto = {
  lastUsedDateTime?: string | null;
  openingTimes?: string | OpeningTimesDto | null;
  timeZone?: string | null;
  time_zone?: string | null;
  isOpen24x7?: boolean | null;
  openingTime?: string | null;
  closingTime?: string | null;
};

type StationLocationDto = {
  latitude?: NumberLike;
  longitude?: NumberLike;
  address?: string | null;
  city?: string | null;
} | null;

export type StationPinDto = {
  id: number | string;
  name?: string | null;
  stationUniqueId?: string | null;
  stationType?: string | null;
  status?: string | null;
  stationStatus?: string | null;
  // TODO(backend): not in the documented response yet; nearby cards fill them in meanwhile.
  totalConnectors?: NumberLike;
  availableConnectors?: NumberLike;
  stationLocation?: StationLocationDto;
};

export type NearbyStationDto = StationMetaDto & {
  id: number | string;
  name?: string | null;
  // TODO(backend): not in the documented /station response (OPEN_QUESTIONS #51).
  stationType?: string | null;
  distance?: NumberLike;
  totalConnectors?: NumberLike;
  availableConnectors?: NumberLike;
  availableFinishConnectors?: NumberLike;
  chargingPreparingConnectors?: NumberLike;
  suspendedConnectors?: NumberLike;
  unavailableFaultedConnectors?: NumberLike;
  connectorTypes?: string | null;
  maxPowerOutput?: NumberLike;
  minStartingPrice?: NumberLike;
  status?: string | null;
  stationStatus?: string | null;
  stationLocation?: StationLocationDto;
};

export type StationStatus = 'available' | 'upcoming' | 'maintenance' | 'unavailable' | 'unknown';

export type Coordinates = { latitude: number; longitude: number };

// From the API's stationType ("Public" / "Private"); null when it sends neither.
export type StationAccessType = 'public' | 'private';

export type StationPin = Coordinates & {
  id: string;
  name: string;
  address: string;
  status: StationStatus;
  access: StationAccessType | null;
  availableConnectors: number | null;
  totalConnectors: number | null;
};

// Connectors per colour: green, blue, yellow, grey.
export type ConnectorGroups = {
  availableFinish: number;
  chargingPreparing: number;
  suspended: number;
  unavailableFaulted: number;
};

export type NearbyStation = Coordinates & {
  id: string;
  name: string;
  address: string;
  distanceKm: number | null;
  access: StationAccessType | null;
  availableConnectors: number | null;
  totalConnectors: number | null;
  // Null when the server sends no group counts; the card then lights only free connectors.
  connectorGroups: ConnectorGroups | null;
  connectorTypes: string[];
  maxPowerKw: number | null;
  pricePerKwhPaise: number | null;
  status: StationStatus;
  // Epoch ms; null hides "Last used".
  lastUsedAt: number | null;
  // Only `true` shows "Open 24/7"; null means the API didn't say.
  open24x7: boolean | null;
  // Null when the server sends no usable opening times.
  openingHours: OpeningHours | null;
};

export type StationSearchQuery = {
  center: Coordinates;
  search: string;
  page: number;
  limit: number;
  signal?: AbortSignal;
};

export type StationAccess = 'any' | 'public' | 'private';

export type StationFilters = {
  minPowerKw: number | null;
  access: StationAccess;
  connectorTypes: ConnectorType[];
};

export type StationFilterParams = {
  min_power_output?: number;
  stationType?: string;
  connectorTypes?: string;
};

export type MapRegion = Coordinates & { latitudeDelta: number; longitudeDelta: number };

type ConnectorDto = {
  id?: number | string | null;
  connectorId?: number | string | null;
  portType?: string | null;
  status?: string | null;
  currentSoc?: NumberLike;
  estimatedFullChargeMinutes?: NumberLike;
  estimatedSessionCompletionMinutes?: NumberLike;
};

type ChargerDto = {
  id?: number | string | null;
  chargerId?: string | null;
  capacity?: NumberLike;
  powerType?: string | null;
  status?: string | null;
  tariff?: { price?: NumberLike }[] | null;
  connectors?: ConnectorDto[] | null;
};

// OCPI "Hours", which the API sends as a JSON string.
export type OpeningTimesDto = {
  twentyfourseven?: boolean | null;
  regular_hours?:
    { weekday?: NumberLike; period_begin?: string | null; period_end?: string | null }[] | null;
  exceptional_openings?: { period_begin?: string | null; period_end?: string | null }[] | null;
  exceptional_closings?: { period_begin?: string | null; period_end?: string | null }[] | null;
};

export type StationDetailsDto = StationMetaDto & {
  id: number | string;
  name?: string | null;
  status?: string | null;
  stationStatus?: string | null;
  helpNumber?: string | null;
  stationType?: string | null;
  amenities?: { name?: string | null }[] | null;
  stationMedia?: { url?: string | null }[] | null;
  stationLocation?: StationLocationDto;
  chargers?: ChargerDto[] | null;
};

export type FavouriteDto = {
  stationId?: number | string | null;
  station?: {
    name?: string | null;
    status?: string | null;
    stationType?: string | null;
    stationLocation?: (StationLocationDto & { state?: string | null }) | null;
  } | null;
};

// No live availability, only the name and place.
export type FavouriteStation = {
  id: string;
  name: string;
  address: string;
  status: StationStatus;
  // As the API sends it, for the label; `status` drives the colour.
  rawStatus: string;
  stationType: string | null;
  coordinates: Coordinates | null;
  distanceKm: number | null;
};

export type Connector = {
  id: string;
  connectorId: string;
  portType: string | null;
  state: ConnectorState;
  label: string;
  socPercent: number | null;
  minutesToFull: number | null;
  minutesToSessionEnd: number | null;
};

export type Charger = {
  id: string;
  chargerId: string;
  capacityKw: number | null;
  powerType: string | null;
  pricePerKwhPaise: number | null;
  connectors: Connector[];
};

export type StationDetails = Coordinates & {
  id: string;
  name: string;
  address: string;
  status: StationStatus;
  rawStatus: string;
  phone: string | null;
  accessType: string | null;
  access: StationAccessType | null;
  amenities: string[];
  imageUrls: string[];
  chargers: Charger[];
  lastUsedAt: number | null;
  open24x7: boolean | null;
  // Null when the server sends no usable opening times; the UI then hides them.
  openingHours: OpeningHours | null;
};

// Weekday 1 = Monday … 7 = Sunday; minutes after local midnight. An overnight period ends past 1440.
export type OpeningPeriod = { weekday: number; begin: number; end: number };

// Exact instants (epoch ms), end exclusive.
export type OpeningException = { begin: number; end: number };

export type OpeningHours = {
  twentyFourSeven: boolean;
  regular: OpeningPeriod[];
  openings: OpeningException[];
  closings: OpeningException[];
  timeZone: string;
};
