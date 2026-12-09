import type { BatteryRange, ChargeMode, Estimate } from '../types/charging.types';

export type StartBody = {
  connectorId: number | string;
  amount: number;
  energy: number;
  percentage?: number;
};

type StartInput = {
  connectorId: string;
  mode: ChargeMode;
  estimate: Estimate;
  battery: BatteryRange;
};

// The old app's body; connector ids go as numbers, as the API sends them.
export function startBody({ connectorId, mode, estimate, battery }: StartInput): StartBody {
  return {
    connectorId: /^\d+$/.test(connectorId) ? Number(connectorId) : connectorId,
    amount: estimate.totalPaise / 100,
    energy: Math.round(estimate.kwh * 100) / 100,
    ...(mode === 'battery' ? { percentage: battery.end } : {}),
  };
}

export function clock(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
