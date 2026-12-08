import { StyleSheet, View } from 'react-native';

import { SearchX, Unplug, type LucideIcon } from 'lucide-react-native';

import { AppButton, AppEmptyState, AppErrorState, AppSkeleton } from '@/shared/components';

import { radius, space } from '@/shared/theme';

import { CHARGING_COPY } from '../constants/charging.constants';

type SetupStatusProps = {
  missing: boolean;
  failed: boolean;
  notFound: boolean;
  fromScan: boolean;
  errorMessage: string;
  onRetry: () => void;
  // Back to the scanner or the map.
  exit: { label: string; icon: LucideIcon; go: () => void };
};

// Charging Summary before the charger is in: no charger named, not found, failed, or loading.
const SetupStatus = ({
  missing,
  failed,
  notFound,
  fromScan,
  errorMessage,
  onRetry,
  exit,
}: SetupStatusProps) => {
  if (missing) {
    return (
      <AppEmptyState
        icon={Unplug}
        title={CHARGING_COPY.loadError}
        description={CHARGING_COPY.missing}
        actionLabel={exit.label}
        actionIcon={exit.icon}
        onAction={exit.go}
      />
    );
  }

  if (failed && notFound) {
    return (
      <AppEmptyState
        icon={SearchX}
        title={CHARGING_COPY.notFound}
        description={fromScan ? CHARGING_COPY.notFoundBody : CHARGING_COPY.notFoundFromStation}
        actionLabel={exit.label}
        actionIcon={exit.icon}
        onAction={exit.go}
      />
    );
  }

  if (failed) {
    return (
      <View style={styles.failed}>
        <AppErrorState
          title={CHARGING_COPY.loadError}
          message={errorMessage}
          onRetry={onRetry}
          retryLabel={CHARGING_COPY.retry}
        />
        {fromScan ? <AppButton label={exit.label} variant="ghost" onPress={exit.go} /> : null}
      </View>
    );
  }

  return (
    <View testID="charging-loading" style={styles.loading}>
      <AppSkeleton height={space[12] * 3} radius={radius.card} />
      <AppSkeleton height={space[12] + space[6]} radius={radius.card} />
      <AppSkeleton height={space[12] * 4} radius={radius.card} />
    </View>
  );
};

export default SetupStatus;

const styles = StyleSheet.create({
  failed: { gap: space[2] },
  loading: { gap: space[3] },
});
