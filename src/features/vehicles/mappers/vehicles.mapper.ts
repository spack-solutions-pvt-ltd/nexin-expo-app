import { cleanRegNo } from '@/shared/utils/regNo';

import type {
  AddVehicleBody,
  Brand,
  Capacity,
  CapacityDto,
  NamedDto,
  NewVehicle,
  Vehicle,
  VehicleDto,
} from '../types/vehicles.types';

const num = (v: number | string | null | undefined): number | null => {
  const n = typeof v === 'string' ? Number(v) : v;
  return typeof n === 'number' && Number.isFinite(n) ? n : null;
};

// The server sent numeric ids; send them back as numbers.
const apiId = (id: string): number | string => (/^\d+$/.test(id) ? Number(id) : id);

export const toNamed = (dto: NamedDto): Brand => ({
  id: String(dto.id),
  name: dto.name?.trim() || '—',
});

export const toCapacity = (dto: CapacityDto): Capacity | null => {
  const kwh = num(dto.capacity ?? dto.value);
  if (kwh === null) {
    return null;
  }

  return { id: String(dto.id), kwh, rangeKm: num(dto.range) };
};

export const toAddVehicleBody = ({ model, capacity, details }: NewVehicle): AddVehicleBody => {
  const mac = details.macId.trim().toUpperCase();
  const amount = details.maxAmount.trim();

  return {
    modelId: apiId(model.id),
    regNo: cleanRegNo(details.regNo),
    ...(capacity.kind === 'preset'
      ? { capacityId: apiId(capacity.capacity.id) }
      : { capacity: capacity.kwh }),
    ...(mac ? { vinNumber: mac } : {}),
    ...(amount ? { maxAmount: Number(amount) } : {}),
  };
};

const text = (v: string | null | undefined): string | null => {
  const trimmed = v?.trim();
  return trimmed ? trimmed : null;
};

const optionalId = (v: number | string | null | undefined): string | null =>
  v === null || v === undefined || v === '' ? null : String(v);

// `capacity` arrives as a number or as { capacity } depending on the endpoint.
export const toVehicle = (dto: VehicleDto): Vehicle => {
  const capacity =
    dto.capacity && typeof dto.capacity === 'object' ? dto.capacity.capacity : dto.capacity;

  return {
    id: String(dto.id),
    regNo: text(dto.regNo)?.toUpperCase() ?? '',
    macId: text(dto.vinNumber),
    maxAmountRupees: num(dto.maxAmount),
    autoCharge: dto.autoCharge === true,
    isPrimary: dto.isPrimary === true,
    capacityId: optionalId(dto.capacityId),
    capacityKwh: num(capacity),
    rangeKm: num(dto.range),
    modelId: optionalId(dto.modelId ?? dto.model?.id),
    modelName: text(dto.model?.name) ?? '',
    brandId: optionalId(dto.model?.brand?.id),
    brandName: text(dto.model?.brand?.name) ?? '',
  };
};
