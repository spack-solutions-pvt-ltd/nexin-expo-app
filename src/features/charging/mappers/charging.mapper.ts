import { toConnectorStatus } from '@/features/stations';

import { rupeesToPaise } from '@/shared/utils/money';
import { cleanRegNo } from '@/shared/utils/regNo';

import type {
  ActiveSession,
  ActiveSessionDto,
  AutoChargeBody,
  AutoChargeLink,
  ChargerSummary,
  ChargerSummaryDto,
  RunningSession,
  RunningSessionDto,
} from '../types/charging.types';
import { spentPaise, toSessionState } from '../utils/session';

const text = (v: string | number | null | undefined) => {
  const s = v === null || v === undefined ? '' : String(v).trim();
  return s || null;
};

const num = (v: number | string | null | undefined) => {
  const n = typeof v === 'string' ? Number(v) : v;
  return typeof n === 'number' && Number.isFinite(n) ? n : null;
};

// Else a QR code for a removed connector would show the first one.
export const isMissingConnector = (
  dto: ChargerSummaryDto | null | undefined,
  connectorId: string,
): boolean => {
  if (!dto) return true;

  const ids = (dto.connectors ?? []).map(c => text(c.connectorId)).filter(Boolean);
  return ids.length > 0 && !ids.includes(connectorId);
};

// Fall back to the requested ids when the charger leaves the connector out.
export const toChargerSummary = (
  dto: ChargerSummaryDto,
  requested: { chargerId: string; connectorId: string },
): ChargerSummary => {
  const connector =
    dto.connectors?.find(c => text(c.connectorId) === requested.connectorId) ?? dto.connectors?.[0];
  const tariff = dto.tariff?.[0];
  const powerType = text(dto.powerType)?.toUpperCase() ?? null;
  const status = toConnectorStatus(connector?.status);

  return {
    chargerId: text(dto.chargerId) ?? requested.chargerId,
    connectorId: text(connector?.connectorId) ?? requested.connectorId,
    stationName: text(dto.station?.name) ?? '',
    powerType,
    isDc: powerType === 'DC',
    capacityKw: num(dto.capacity),
    portType: text(connector?.portType),
    connectorState: status.state,
    connectorLabel: status.label,
    ratePaise: rupeesToPaise(num(tariff?.price)),
    gstPercent: Math.max(0, num(tariff?.gst) ?? 0),
  };
};

const time = (v: string | null | undefined) => {
  const ms = v ? Date.parse(v) : NaN;
  return Number.isFinite(ms) ? ms : null;
};

export const toActiveSession = (dto: ActiveSessionDto, sessionId: string): ActiveSession => {
  const tx = dto.transaction ?? {};
  const latest = dto.latestTransactionDetail ?? {};
  const powerType = text(tx.charger?.powerType)?.toUpperCase() ?? null;
  const kwh = Math.max(0, num(tx.totalWh) ?? 0) / 1000;
  const ratePaise = rupeesToPaise(num(tx.calcPrice));
  const taxPercent = Math.max(0, num(tx.calcTaxPercent) ?? 0);
  const stopSoc = num(tx.stopSoc);
  const target = num(tx.targetKwh);
  const price = num(tx.price);

  return {
    sessionId,
    id: text(tx.id),
    transactionId: text(tx.transactionId),
    chargerId: text(tx.chargerId) ?? text(tx.charger?.chargerId) ?? '',
    chargerName: text(tx.charger?.chargerId) ?? text(tx.chargerId) ?? '',
    stationName: text(tx.charger?.station?.name) ?? '',
    powerType,
    isDc: powerType === 'DC',
    portType: text(dto.connectorDetails?.[0]?.portType),
    state: toSessionState(num(tx.status)),
    startedAt: time(tx.startDate),
    endedAt: time(tx.updatedAt),
    kwh,
    ratePaise,
    taxPercent,
    spentPaise: spentPaise(kwh, ratePaise, taxPercent),
    paidPaise: price !== null ? rupeesToPaise(price) : null,
    batteryPercent: num(latest.batteryPercentage) ?? (stopSoc && stopSoc > 0 ? stopSoc : null),
    startSoc: num(tx.startSoc),
    stopSoc,
    powerKw: num(latest.powerOffered),
    evDemandKw: num(latest.currentImportEv),
    targetKwh: target && target > 0 ? target : null,
    helpNumber: text(tx.charger?.station?.helpNumber),
    macId: text(tx.macId),
    vehicleId: text(tx.vehicleId),
  };
};

export const toRunningSessions = (data: unknown): RunningSession[] => {
  const items: unknown[] = Array.isArray(data) ? data : data ? [data] : [];
  const ids = items
    .map(item => (item && typeof item === 'object' ? (item as RunningSessionDto).sessionId : null))
    .map(id => text(id ?? null))
    .filter((id): id is string => !!id);
  return [...new Set(ids)].map(sessionId => ({ sessionId }));
};

// The old app's body: model, plate, the MAC as `vinNumber`, max amount.
export const toAutoChargeBody = (link: AutoChargeLink): AutoChargeBody => {
  const amount = link.maxAmountRupees;

  return {
    modelId: /^\d+$/.test(link.modelId) ? Number(link.modelId) : link.modelId,
    regNo: cleanRegNo(link.regNo),
    vinNumber: link.macId.trim().toUpperCase(),
    ...(amount !== null ? { maxAmount: amount } : {}),
  };
};

// `data` is the session id (BLUEPRINT, old app); anything else is reported.
export const toStartedSessionId = (data: unknown): string | null =>
  typeof data === 'string' || typeof data === 'number' ? String(data).trim() || null : null;
