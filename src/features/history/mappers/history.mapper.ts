import { sessionStatusOf } from '@/shared/utils/sessionStatus';

import type {
  ChargingSession,
  Invoice,
  InvoiceDto,
  SessionDto,
  SessionStatus,
} from '../types/history.types';
import { minutesBetween } from '../utils/history';

const num = (v: number | string | null | undefined): number | null => {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

const text = (v: number | string | null | undefined): string | null => {
  const s = v === null || v === undefined ? '' : String(v).trim();
  return s ? s : null;
};

const paise = (v: number | string | null | undefined): number | null => {
  const n = num(v);
  return n === null ? null : Math.round(n * 100);
};

export const toStatus = (code: number | string | null | undefined): SessionStatus | null => {
  const n = num(code);
  return n === null ? null : sessionStatusOf(n);
};

export const toSession = (dto: SessionDto): ChargingSession => {
  const wh = num(dto.totalWh);
  return {
    id: String(dto.id),
    transactionId: text(dto.transactionId),
    status: toStatus(dto.status) ?? 'failed',
    startedAt: text(dto.startDate),
    energyKwh: wh === null ? null : wh / 1000,
    durationMin: num(dto.charginDuration),
    costPaise: paise(dto.price),
    connectorId: text(dto.connectorId),
    sessionId: text(dto.session?.sessionId),
    powerKw: num(dto.charger?.capacity),
    powerType: text(dto.charger?.powerType),
    stationName: text(dto.charger?.station?.name) ?? '',
    address: text(dto.charger?.station?.stationLocation?.address) ?? '',
  };
};

// Old invoice maths: rate = amount / kWh, tax split equally into SGST and CGST.
export const toInvoice = (dto: InvoiceDto): Invoice => {
  const wh = num(dto.totalWh);
  const kwh = wh === null ? null : wh / 1000;
  const energyPaise = paise(dto.amount);
  const place = dto.charger?.station?.stationLocation;
  const address = [place?.address, place?.city, place?.state, place?.pincode, place?.country]
    .map(part => text(part))
    .filter(Boolean)
    .join(', ');

  return {
    id: String(dto.id),
    transactionId: text(dto.transactionId),
    status: toStatus(dto.status),
    startedAt: text(dto.startDate),
    stoppedAt: text(dto.stopDate),
    durationMin: minutesBetween(text(dto.startDate), text(dto.stopDate)),
    energyKwh: kwh,
    startSoc: num(dto.startSoc),
    stopSoc: num(dto.stopSoc),
    chargerType: text(dto.charger?.powerType),
    connectorType: text(dto.connectorDetails?.portType),
    chargerId: text(dto.chargerId),
    connectorId: text(dto.connectorId),
    stationName: text(dto.charger?.station?.name) ?? '',
    address,
    helpNumber: text(dto.charger?.station?.helpNumber),
    vehicleRegNo: text(dto.vehicle?.regNo)?.toUpperCase() ?? null,
    energyPaise,
    ratePaise: energyPaise !== null && kwh ? Math.round(energyPaise / kwh) : null,
    taxPaise: paise(dto.gst),
    taxPercent: num(dto.calcTaxPercent),
    totalPaise: paise(dto.price),
  };
};
