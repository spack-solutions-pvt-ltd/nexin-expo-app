import type { ConnectorState } from '@brand/schema';

import type { StationAccess, StationAccessType, StationFilters } from '../types/stations.types';

export const NEARBY_LIMIT = 5;

// Wait for the map to stop moving before re-clustering.
export const REGION_SETTLE_MS = 250;

export const CLUSTER_RADIUS_PX = 60;
export const MARKER_TRACK_MS = 500;
export const CLUSTER_MAX_ZOOM = 16;
export const MY_LOCATION_ZOOM_DELTA = 0.01;
// iOS Google Maps reads an unset maxZoom as 0 and crashes when minZoom is above it.
export const MAP_MAX_ZOOM = 20;

export const ERROR_TOAST_COOLDOWN_MS = 3_000;

// Past this a drive-time estimate stops meaning anything.
export const MAX_ETA_KM = 300;

export const POWER_OPTIONS_KW = [7, 22, 50, 120] as const;

export const ACCESS_OPTIONS: { value: StationAccess; label: string }[] = [
  { value: 'any', label: 'Any' },
  { value: 'public', label: 'Public' },
  { value: 'private', label: 'Private' },
];

export const DEFAULT_FILTERS: StationFilters = {
  minPowerKw: null,
  access: 'any',
  connectorTypes: [],
};

export const STATIONS_HREF = {
  list: '/(app)/(tabs)/stations',
  search: { pathname: '/(app)/(tabs)/stations', params: { focus: '1' } },
  scan: '/(app)/scan',
} as const;

// The old app's 5 flashed skeletons on every scroll.
export const STATIONS_PAGE_SIZE = 10;
export const SEARCH_DEBOUNCE_MS = 500;
export const LOAD_MORE_THRESHOLD = 0.4;

export const LIST_COPY = {
  title: 'Stations',
  subtitle: 'Nearest charging stations first',
  searchPlaceholder: 'Search stations...',
  clearSearch: 'Clear search',
  locationOffTitle: 'Location is off',
  locationOffBody: 'Turn on location to see charging stations near you.',
  enableLocation: 'Enable location',
  loadError: "Couldn't load stations",
  loadMoreError: "Couldn't load more stations",
  retry: 'Retry',
  noResults: 'No stations found',
  noResultsBody: 'Try searching with a different keyword.',
  clearSearchAction: 'Clear Search',
  emptyTitle: 'No stations available',
  emptyBody: 'Stations will appear here once available.',
  unavailable: 'Unavailable',
  free: (available: number, total: number) => `${available}/${total} Free`,
};

export const MAP_COPY = {
  searchPlaceholder: 'Search stations',
  filters: 'Filters',
  myLocation: 'Go to my location',
  viewAll: 'View all',
  loadError: "Couldn't load charging stations. Please try again.",
  loadErrorShort: "Couldn't load stations",
  retry: 'Retry',
  emptyTitle: 'No stations found here',
  emptyFiltered: 'Try clearing your filters',
  clearFilters: 'Clear filters',
  locationError: "Couldn't find your location. Please try again.",
  nearbyLoading: 'Finding stations around you',
  locatingYou: 'Finding your location',
  loadingStations: 'Loading stations',
  connectorCount: (n: number) => (n === 1 ? '1 connector' : `${n} connectors`),
  connectorsFree: (available: number, total: number) =>
    `${available} of ${total} connectors available`,
  nearbyHeading: (n: number) =>
    n === 1 ? '1 charging station near you' : `${n} charging stations near you`,
  nearbyHeadingOff: 'Charging stations near you',
  unavailableTitle: "Map isn't available in this build",
  unavailableBuild: 'Install the latest app build to see stations on the map.',
  unavailableKey: 'This build has no Google Maps key. Stations still show below.',
} as const;

export const CARD_COPY = {
  price: '/kWh',
  directions: 'Directions to',
  lastUsed: 'Last used',
  justNow: 'just now',
  open24x7: 'Open 24/7',
} as const;

export const STATUS_INFO_COPY = {
  title: 'Status guide',
  open: 'Status guide',
  connectors: 'Connector',
  stations: 'Station',
  types: 'Type',
} as const;

// One meaning per connector state, shared so every screen explains a status the same way.
export const CONNECTOR_MEANING = {
  available: 'Connector is free and ready for charging.',
  preparing: 'Charging session is being initiated.',
  charging: 'Vehicle is actively charging.',
  suspendedEv: 'Charging is paused by the vehicle.',
  suspendedEvse: 'Charging is paused by the charging station.',
  finishing: 'Session has ended, but the connector is not yet available.',
  reserved: 'Connector is reserved for another user.',
  engaged: 'Connector is in use by another vehicle.',
  unavailable: 'Connector is temporarily disabled or under maintenance.',
  faulted: 'Connector has a technical fault.',
  offline: 'Connector is offline and not reporting.',
  unknown: "Connector status isn't known right now.",
} as const satisfies Record<ConnectorState, string>;

// Raw OCPP codes through the app's own mapper, so the guide shows what the map shows.
export const CONNECTOR_LEGEND = [
  { status: 'Available', description: 'Free to charge' },
  { status: 'Preparing', description: 'Starting session' },
  { status: 'Charging', description: 'Charging now' },
  { status: 'SuspendedEV', description: 'Paused by vehicle' },
  { status: 'SuspendedEVSE', description: 'Paused by charger' },
  { status: 'Finishing', description: 'Ending, not free yet' },
  { status: 'Engaged', description: 'In use' },
  { status: 'Unavailable', description: 'Disabled for now' },
  { status: 'Faulted', description: 'Technical fault' },
] as const;

export const STATION_LEGEND = [
  { status: 'Available', description: 'Station is available' },
  { status: 'Not Available', description: 'None free right now' },
  { status: 'Under Maintenance', description: 'Being serviced' },
  { status: 'Up-Coming', description: 'Opening soon' },
] as const;

// How to read the connector count on station cards.
export const COUNT_LEGEND = [
  { title: '2/4 Free', description: '2 of 4 connectors free', tone: 'free' },
  { title: '0/4 Free', description: 'All 4 connectors in use', tone: 'none' },
] as const;

export const ACCESS_LEGEND = {
  public: {
    title: 'Public station',
    body: 'Anyone can charge here.',
  },
  private: {
    title: 'Private station',
    body: 'Restricted access. Not open to the public.',
  },
} as const satisfies Record<StationAccessType, { title: string; body: string }>;

// Status guide boxes: between the station card's 28 pt badges and the list cards' 20 pt.
export const LEGEND_BOX = 24;

// The badge's only text; the type itself is its screen-reader label.
export const ACCESS_MARK = 'P';

export const ACCESS_COPY = {
  public: 'Public',
  private: 'Private',
} as const satisfies Record<StationAccessType, string>;

// Older than this, the card hides "Last used".
export const LAST_USED_MAX_DAYS = 3;

export const FILTERS_COPY = {
  title: 'Filters',
  minPower: 'Min. Power',
  anyPower: 'Any',
  access: 'Accessibility',
  connectors: 'Connectors',
  clear: 'Clear',
  apply: 'Apply Filters',
} as const;

export const DETAILS_HREF = {
  chargingSummary: '/(app)/charging-summary',
  home: '/(app)/(tabs)/home',
} as const;

export const DETAILS_COPY = {
  battery: (percent: number) => `Battery ${percent}%`,
  back: 'Back',
  share: 'Share station',
  addFavourite: 'Add to favourites',
  removeFavourite: 'Remove from favourites',
  added: 'Added to favourites',
  removed: 'Removed from favourites',
  directions: 'Get Directions',
  call: 'Call station',
  chargers: 'Chargers',
  tip: 'Tap a connector to start charging',
  amenities: 'Amenities',
  hours: 'Hours',
  lastUsed: 'Last used',
  noChargers: 'No chargers listed yet',
  noChargersBody: 'This station has no chargers to show right now.',
  loadError: "Couldn't load this station",
  retry: 'Retry',
  mapsTitle: 'Open directions in',
  appleMaps: 'Apple Maps',
  googleMaps: 'Google Maps',
  shareError: 'Unable to share station details',
  callError: 'Calling is not supported on this device',
  unknownType: 'Unknown type',
  power: 'Max power',
  address: 'Address',
  helpLine: 'Help line',
  directionsShort: 'Directions',
  chargerCount: 'Chargers',
  connectorCount: 'Connectors',
  connectorType: 'Connector type',
  connectorsFree: 'Connectors free',
  price: 'Starting Price',
  route: 'Route',
  mapPreview: 'Map preview, opens directions',
  copy: 'Copy',
  copied: 'Address copied',
  chargerIdCopied: 'Charger ID copied',
  copyChargerIdHint: 'Copies the charger ID',
  access: 'Access Type',
  photo: 'Station photo',
  illustration: 'Electric cars charging at a station',
  info: 'Info',
  sections: 'Station sections',
  noInfo: 'No details yet',
  noInfoBody: 'This station has not shared any details yet.',
} as const;

export const DETAILS_TABS = ['chargers', 'info'] as const;
export type DetailsTab = (typeof DETAILS_TABS)[number];

export const connectorTitle = (connectorId: string) => `Connector ${connectorId}`;
export const freeBadge = (free: number, total: number) => `${free}/${total} free`;
export const chargerIdLabel = (id: string) => `Charger ID ${id}`;
export const pageLabel = (page: number, total: number) => `Photo ${page} of ${total}`;
export const moreCells = (count: number) => `+${count}`;
export const pad2 = (value: number) => String(value).padStart(2, '0');
export const FAVOURITES_HREF = {
  profile: '/(app)/(tabs)/profile',
  map: '/(app)/(tabs)/home',
} as const;

export const FAVOURITES_COPY = {
  title: 'Favourite Spots',
  subtitle: (n: number) => (n === 1 ? '1 saved station' : `${n} saved stations`),
  subtitleEmpty: 'Stations you heart show up here',
  searchPlaceholder: 'Search favourites...',
  clearSearch: 'Clear search',
  remove: (name: string) => `Remove ${name} from favourites`,
  removed: 'Removed from favourites',
  directions: (name: string) => `Directions to ${name}`,
  go: 'Directions',
  open: 'Opens the station',
  unknownStation: 'Charging station',
  emptyTitle: 'No favourites yet',
  emptyBody: 'Tap the heart on any station to save it here.',
  findStations: 'Find stations',
  noResults: 'No favourites found',
  noResultsBody: 'Try a different name or area.',
  clearSearchAction: 'Clear Search',
  loadError: "Couldn't load your favourites",
  loadMoreError: "Couldn't load more favourites",
  retry: 'Retry',
} as const;

export const WEEKDAY_NAMES = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
] as const;

export const MONTH_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

export const OPENING_COPY = {
  open24: '24/7 Open',
  open: 'Open now',
  closedNow: 'Closed now',
  closed: 'Closed',
  allDay: 'Open 24 hours',
  title: 'Opening hours',
  today: 'Today',
  special: 'Special hours',
  specialOpen: 'Open',
  specialClosed: 'Closed',
  show: 'Show opening hours',
  hide: 'Hide opening hours',
  weekly: 'Weekly hours',
  timeline: 'Today’s hours',
  at: (time: string) => `at ${time}`,
  tomorrowAt: (time: string) => `tomorrow at ${time}`,
  dayAt: (day: string, time: string) => `${day} at ${time}`,
  closes: (when: string) => `Closes ${when}`,
  opens: (when: string) => `Opens ${when}`,
  closedOn: (day: string) => `Closed on ${day}`,
} as const;
