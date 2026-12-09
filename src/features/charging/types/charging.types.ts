import type { ConnectorState } from '@brand/schema';

type NumberLike = number | string | null | undefined;

export type ChargerSummaryDto = {
  chargerId?: string | null;
  powerType?: string | null;
  capacity?: NumberLike;
  station?: { id?: number | string | null; name?: string | null } | null;
  tariff?: { price?: NumberLike; gst?: NumberLike }[] | null;
  connectors?:
    | {
        connectorId?: number | string | null;
        portType?: string | null;
        status?: string | null;
      }[]
    | null;
};

export type ChargerSummary = {
  chargerId: string;
  connectorId: string;
  stationName: string;
  powerType: string | null;
  isDc: boolean;
  capacityKw: number | null;
  portType: string | null;
  connectorState: ConnectorState;
  connectorLabel: string;
  ratePaise: number;
  gstPercent: number;
};

export type ChargeMode = 'amount' | 'energy' | 'battery';

export type BatteryRange = { start: number; end: number };

export type ChargeInputs = {
  amount: string;
  energy: string;
  battery: BatteryRange;
};

export type Estimate = {
  basePaise: number;
  taxPaise: number;
  totalPaise: number;
  kwh: number;
  // Null without the vehicle's battery size.
  batteryGain: number | null;
  targetPercent: number | null;
};

// Fields as BLUEPRINT C3 lists them.
export type ActiveSessionDto = {
  transaction?: {
    id?: number | string | null;
    transactionId?: number | string | null;
    chargerId?: number | string | null;
    status?: NumberLike;
    startDate?: string | null;
    updatedAt?: string | null;
    totalWh?: NumberLike;
    calcPrice?: NumberLike;
    calcTaxPercent?: NumberLike;
    price?: NumberLike;
    startSoc?: NumberLike;
    stopSoc?: NumberLike;
    targetKwh?: NumberLike;
    vehicleId?: number | string | null;
    macId?: string | null;
    charger?: {
      powerType?: string | null;
      chargerId?: string | null;
      station?: { name?: string | null; helpNumber?: string | null } | null;
    } | null;
  } | null;
  connectorDetails?: { portType?: string | null }[] | null;
  latestTransactionDetail?: {
    batteryPercentage?: NumberLike;
    powerOffered?: NumberLike;
    currentImportEv?: NumberLike;
  } | null;
};

export type SessionState = 'active' | 'completed' | 'failed' | 'unknown';

export type ActiveSession = {
  sessionId: string;
  // The transaction's database id (invoice) and OCPP id (stop).
  id: string | null;
  transactionId: string | null;
  // The stop endpoint takes this (#35).
  chargerId: string;
  chargerName: string;
  stationName: string;
  powerType: string | null;
  isDc: boolean;
  portType: string | null;
  state: SessionState;
  startedAt: number | null;
  // On a finished session, when it ended.
  endedAt: number | null;
  kwh: number;
  ratePaise: number;
  taxPercent: number;
  spentPaise: number;
  // Null until the server has settled a price.
  paidPaise: number | null;
  batteryPercent: number | null;
  startSoc: number | null;
  stopSoc: number | null;
  powerKw: number | null;
  // `currentImportEv`, shown as kW like the old app (#36).
  evDemandKw: number | null;
  targetKwh: number | null;
  helpNumber: string | null;
  // A MAC with no matching vehicle can be linked for auto charge.
  macId: string | null;
  vehicleId: string | null;
};

// BLUEPRINT says an array, the old app read one object; both are accepted (#37).
export type RunningSessionDto = { sessionId?: number | string | null };

export type RunningSession = { sessionId: string; session?: ActiveSession };

export type AutoChargeLink = {
  modelId: string;
  regNo: string;
  macId: string;
  maxAmountRupees: number | null;
};

export type AutoChargeBody = {
  modelId: number | string;
  regNo: string;
  vinNumber: string;
  maxAmount?: number;
};
