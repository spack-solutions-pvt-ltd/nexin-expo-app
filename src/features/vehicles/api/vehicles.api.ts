import { api, unwrap, type Envelope } from '@/core/api';
import { ENDPOINTS } from '@/core/endpoints';

import { toNamed, toCapacity, toAddVehicleBody, toVehicle } from '../mappers/vehicles.mapper';
import type {
  Brand,
  Capacity,
  CapacityDto,
  Model,
  NamedDto,
  NewVehicle,
  Vehicle,
  VehicleDto,
} from '../types/vehicles.types';

export const vehiclesApi = {
  getBrands: async (): Promise<Brand[]> => {
    const res = await api.get<Envelope<NamedDto[]>>(ENDPOINTS.VEHICLES.BRANDS);
    return (unwrap(res) ?? []).map(toNamed);
  },

  getModels: async (brandId: string): Promise<Model[]> => {
    const res = await api.get<Envelope<NamedDto[]>>(ENDPOINTS.VEHICLES.MODELS(brandId));
    return (unwrap(res) ?? []).map(toNamed);
  },

  getCapacities: async (modelId: string): Promise<Capacity[]> => {
    const res = await api.get<Envelope<CapacityDto[]>>(ENDPOINTS.VEHICLES.CAPACITIES(modelId));
    return (unwrap(res) ?? []).map(toCapacity).filter((c): c is Capacity => c !== null);
  },

  addVehicle: async (vehicle: NewVehicle): Promise<void> => {
    await api.post(ENDPOINTS.VEHICLES.ADD, toAddVehicleBody(vehicle));
  },

  getVehicles: async (): Promise<Vehicle[]> => {
    const res = await api.get<Envelope<VehicleDto[] | null>>(ENDPOINTS.VEHICLES.LIST);
    return (unwrap(res) ?? []).map(toVehicle);
  },

  // TODO(backend): how to clear an emptied MAC ID or max amount on edit (OPEN_QUESTIONS #23).
  updateVehicle: async (vehicleId: string, vehicle: NewVehicle): Promise<void> => {
    await api.put(ENDPOINTS.VEHICLES.ITEM(vehicleId), toAddVehicleBody(vehicle));
  },

  setAutoCharge: async (vehicleId: string, autoCharge: boolean): Promise<void> => {
    await api.patch(ENDPOINTS.VEHICLES.ITEM(vehicleId), { autoCharge });
  },

  setPrimary: async (vehicleId: string): Promise<void> => {
    await api.patch(ENDPOINTS.VEHICLES.PRIMARY(vehicleId));
  },

  deleteVehicle: async (vehicleId: string): Promise<void> => {
    await api.delete(ENDPOINTS.VEHICLES.ITEM(vehicleId));
  },
};
