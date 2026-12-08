import { StyleSheet, View } from 'react-native';

import { ArrowLeft, Car } from 'lucide-react-native';

import { AppEmptyState, AppErrorState, AppSkeleton } from '@/shared/components';

import { radius, space } from '@/shared/theme';

import { EDIT_VEHICLE_COPY, VEHICLES_COPY } from '../constants/vehicles.constants';

type EditVehiclePendingProps = {
  loading: boolean;
  failed: boolean;
  errorMessage: string;
  onRetry: () => void;
  onBackToList: () => void;
};

// Before the form: loading, a failed load with Retry, or the vehicle is gone.
const EditVehiclePending = ({
  loading,
  failed,
  errorMessage,
  onRetry,
  onBackToList,
}: EditVehiclePendingProps) => {
  if (loading) {
    return (
      <View testID="edit-vehicle-loading" style={styles.loading}>
        <AppSkeleton height={space[12] * 2} radius={radius.card} />
        <AppSkeleton height={space[12] * 4} radius={radius.card} />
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

  return (
    <AppEmptyState
      icon={Car}
      title={EDIT_VEHICLE_COPY.notFound}
      description={EDIT_VEHICLE_COPY.notFoundBody}
      actionLabel={EDIT_VEHICLE_COPY.backToList}
      actionIcon={ArrowLeft}
      onAction={onBackToList}
    />
  );
};

export default EditVehiclePending;

const styles = StyleSheet.create({
  loading: { gap: space[3] },
});
