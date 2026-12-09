import { useEffect, useState } from 'react';

import { sortVehicles, vehiclesApi, type Vehicle } from '@/features/vehicles';

import { useRefocus, useRequest } from '@/core/request';
import { toast } from '@/shared/utils/toast';

import { CHARGING_COPY } from '../constants/charging.constants';

const loadVehicles = async () => sortVehicles(await vehiclesApi.getVehicles());

export const useChargingVehicle = () => {
  const request = useRequest(loadVehicles);
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const { refetch, error } = request;

  useRefocus(refetch);

  useEffect(() => {
    if (error) toast.error(CHARGING_COPY.vehiclesError);
  }, [error]);

  const vehicles: Vehicle[] = request.data ?? [];
  const vehicle =
    vehicles.find(item => item.id === pickedId) ??
    vehicles.find(item => item.isPrimary) ??
    vehicles[0] ??
    null;

  return {
    vehicles,
    vehicle,
    loading: !request.data && request.loading,
    refresh: refetch,
    sheetOpen,
    openSheet: () => setSheetOpen(true),
    closeSheet: () => setSheetOpen(false),
    pick: (item: Vehicle) => {
      setPickedId(item.id);
      setSheetOpen(false);
    },
  };
};
