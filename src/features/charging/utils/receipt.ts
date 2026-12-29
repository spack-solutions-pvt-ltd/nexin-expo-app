import type { SessionReceiptData } from '@/features/history';

import { batteryRange } from './session';
import type { ActiveSession } from '../types/charging.types';

const iso = (ms: number | null) => (ms === null ? null : new Date(ms).toISOString());

// The price includes GST, so the cost is worked back from it and the lines always add up.
export function receiptBilling(totalPaise: number, taxPercent: number) {
  if (taxPercent <= 0) return { energyPaise: totalPaise, taxPaise: null, taxPercent: null };

  const energyPaise = Math.round((totalPaise * 100) / (100 + taxPercent));
  return { energyPaise, taxPaise: totalPaise - energyPaise, taxPercent };
}

export function toSessionReceipt(session: ActiveSession): SessionReceiptData {
  const { startedAt, endedAt } = session;
  const totalPaise = session.paidPaise ?? session.spentPaise;
  const durationMin =
    startedAt !== null && endedAt !== null && endedAt >= startedAt
      ? (endedAt - startedAt) / 60000
      : null;

  return {
    outcome: session.state === 'completed' ? 'completed' : 'stopped',
    stationName: session.stationName || null,
    sessionId: session.transactionId ?? session.sessionId,
    chargerId: session.chargerName || null,
    powerType: session.powerType,
    connectorType: session.portType,
    connectorId: null,
    startedAt: iso(startedAt),
    endedAt: iso(endedAt),
    durationMin,
    energyKwh: session.kwh,
    battery: session.isDc ? batteryRange(session) : null,
    ratePaise: session.ratePaise || null,
    ...receiptBilling(totalPaise, session.taxPercent),
    totalPaise,
    paymentStatus: null,
  };
}
