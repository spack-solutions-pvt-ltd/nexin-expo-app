import { StyleSheet, View } from 'react-native';

import { Car } from 'lucide-react-native';
import Animated from 'react-native-reanimated';

import { AppEmptyState, AppErrorState, AppSkeleton } from '@/shared/components';

import VehicleCard from './VehicleCard';

import { radius, space } from '@/shared/theme';

import { riseIn } from '@/shared/utils/motion';

import { VEHICLES_COPY } from '../constants/vehicles.constants';
import type { Vehicle } from '../types/vehicles.types';

type VehicleListProps = {
  loading: boolean;
  failed: boolean;
  errorMessage: string;
  empty: boolean;
  vehicles: Vehicle[];
  title: (vehicle: Vehicle) => string;
  isBusy: (vehicle: Vehicle) => boolean;
  onRetry: () => void;
  onOpen: (vehicle: Vehicle) => void;
  onMore: (vehicle: Vehicle) => void;
  onToggleAutoCharge: (vehicle: Vehicle) => void;
};

const SKELETONS = 3;

// The vehicle cards, or the loading, error or empty state in their place.
const VehicleList = ({
  loading,
  failed,
  errorMessage,
  empty,
  vehicles,
  title,
  isBusy,
  onRetry,
  onOpen,
  onMore,
  onToggleAutoCharge,
}: VehicleListProps) => {
  if (loading) {
    return (
      <View testID="vehicles-loading" style={styles.loading}>
        {Array.from({ length: SKELETONS }, (_, index) => (
          <AppSkeleton key={index} height={space[12] * 3} radius={radius.card} />
        ))}
      </View>
    );
  }

  if (failed) {
    return (
      <AppErrorState
        title={VEHICLES_COPY.loadError}
        message={errorMessage}
        onRetry={onRetry}
        retryLabel={VEHICLES_COPY.retry}
      />
    );
  }

  if (empty) {
    return (
      <AppEmptyState
        icon={Car}
        title={VEHICLES_COPY.emptyTitle}
        description={VEHICLES_COPY.emptyBody}
      />
    );
  }

  return (
    <>
      {vehicles.map((vehicle, index) => (
        <Animated.View key={vehicle.id} entering={riseIn(index + 1)}>
          <VehicleCard
            vehicle={vehicle}
            title={title(vehicle)}
            busy={isBusy(vehicle)}
            onPress={() => onOpen(vehicle)}
            onMore={() => onMore(vehicle)}
            onToggleAutoCharge={() => onToggleAutoCharge(vehicle)}
          />
        </Animated.View>
      ))}
    </>
  );
};

export default VehicleList;

const styles = StyleSheet.create({
  loading: { gap: space[3] },
});
