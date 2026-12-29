import type { HistoryTab, SessionStatus } from '../types/history.types';

export const HISTORY_HREF = {
  list: '/(app)/charging/history',
  profile: '/(app)/(tabs)/profile',
} as const;

export const HISTORY_TABS: HistoryTab[] = ['all', 'completed', 'active'];

export const HISTORY_COPY = {
  title: 'Charging History',
  subtitle: (n: number) => (n === 1 ? '1 session' : `${n} sessions`),
  subtitleEmpty: 'Every charge you make shows up here',
  tabs: { all: 'All', completed: 'Completed', active: 'Active' } satisfies Record<
    HistoryTab,
    string
  >,
  tabsLabel: 'Filter sessions',
  emptyTitle: 'No charging sessions yet',
  emptyBody: 'Your charging sessions will appear here.',
  emptyFiltered: {
    completed: 'No completed sessions yet',
    active: 'No active sessions right now',
  },
  loadError: "Couldn't load your charging history",
  retry: 'Retry',
  connector: (id: string) => `C${id}`,
  power: (kw: number, type: string | null) => (type ? `${kw} kW ${type}` : `${kw} kW`),
  unknownStation: 'Charging station',
  open: 'Opens the invoice',
} as const;

export const STATUS_COPY: Record<SessionStatus, string> = {
  completed: 'Completed',
  active: 'In progress',
  failed: 'Failed',
};

export const RECEIPT_COPY = {
  overline: 'EV charging receipt',
  completed: 'Charging session completed',
  stopped: 'Charging session stopped',
  thanks: 'Your vehicle has been charged.\nThank you for charging with us!',
  thanksStopped: 'Thank you for charging with us!',
  sessionId: 'Session ID',
  charger: 'Charger',
  connector: 'Connector',
  start: 'Start',
  end: 'End',
  duration: 'Duration',
  energy: 'Energy Delivered',
  battery: 'Battery',
  rate: 'Rate',
  ratePerKwh: (rate: string) => `${rate}/kWh`,
  chargingCost: 'Charging cost',
  totalPaid: 'Total amount paid',
} as const;

export const INVOICE_COPY = {
  title: 'Invoice',
  subtitle: 'Your charging receipt',
  totalPaid: 'Total paid',
  sessionId: 'Session ID',
  session: 'Session',
  dateTime: 'Date & time',
  energy: 'Energy Delivered',
  duration: 'Charging time',
  battery: 'Battery',
  soc: (start: number, stop: number) => `${start}% → ${stop}%`,
  chargerType: 'Charger type',
  connector: 'Connector',
  chargerId: 'Charger ID',
  location: 'Location',
  address: 'Address',
  vehicle: 'Vehicle',
  helpLine: 'Help line',
  billing: 'Billing',
  energyCharge: 'Energy charge',
  rate: 'Price per unit',
  ratePerKwh: (rate: string) => `${rate}/kWh`,
  sgst: (percent: string) => `SGST (${percent}%)`,
  cgst: (percent: string) => `CGST (${percent}%)`,
  gst: (percent: string) => `GST (${percent}%)`,
  tax: 'Tax',
  total: 'Total amount',
  download: 'Download Invoice',
  downloading: 'Preparing invoice…',
  downloadError: "Couldn't download the invoice. Please try again.",
  notReady: "The invoice isn't ready yet. Try again in a minute.",
  needsUpdate: 'Update the app to download invoices',
  pdfTitle: 'Charging invoice',
  activeNote: 'This session is still charging. The invoice is ready once it ends.',
  loadError: "Couldn't load this invoice",
  retry: 'Retry',
} as const;
