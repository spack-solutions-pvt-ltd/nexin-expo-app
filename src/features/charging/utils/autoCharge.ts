import { z } from 'zod';

import type { Vehicle } from '@/features/vehicles';

import { cleanRegNo, regNoSchema } from '@/shared/utils/regNo';

import { AUTO_CHARGE_COPY } from '../constants/charging.constants';
import type { ActiveSession } from '../types/charging.types';

// Old app rule.
export const canLinkAutoCharge = (session: Pick<ActiveSession, 'macId' | 'vehicleId'> | null) =>
  !!session?.macId && !session.vehicleId;

// The one with the typed plate first; none means the model isn't in My Vehicles.
export function matchVehicle(
  vehicles: Vehicle[],
  modelId: string | null,
  regNo: string,
): Vehicle | null {
  if (!modelId) return null;

  const sameModel = vehicles.filter(v => v.modelId === modelId);
  const reg = cleanRegNo(regNo);
  return sameModel.find(v => cleanRegNo(v.regNo) === reg) ?? sameModel[0] ?? null;
}

export const autoChargeSchema = z.object({
  brandId: z.string().min(1, AUTO_CHARGE_COPY.brandRequired),
  modelId: z.string().min(1, AUTO_CHARGE_COPY.modelRequired),
  macId: z.string().trim().min(1, AUTO_CHARGE_COPY.macIdRequired),
  regNo: regNoSchema,
  maxAmount: z
    .string()
    .trim()
    .refine(v => v === '' || /^\d+$/.test(v), { message: AUTO_CHARGE_COPY.maxAmountInvalid }),
});

export type AutoChargeForm = z.infer<typeof autoChargeSchema>;
