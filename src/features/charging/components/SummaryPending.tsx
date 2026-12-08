import { StyleSheet, View } from 'react-native';

import { Zap } from 'lucide-react-native';

import { AppEmptyState, AppErrorState, AppSkeleton } from '@/shared/components';

import { radius, space } from '@/shared/theme';

import { SUMMARY_COPY } from '../constants/charging.constants';

type SummaryPendingProps = {
  running: boolean;
  failed: boolean;
  errorMessage: string;
  ringSize: number;
  onRetry: () => void;
  onViewLive: () => void;
};

// Everything before there is a finished session to show: still charging, failed, or loading.
const SummaryPending = ({
  running,
  failed,
  errorMessage,
  ringSize,
  onRetry,
  onViewLive,
}: SummaryPendingProps) => {
  if (running) {
    return (
      <AppEmptyState
        icon={Zap}
        title={SUMMARY_COPY.stillChargingTitle}
        description={SUMMARY_COPY.stillChargingBody}
        actionLabel={SUMMARY_COPY.viewLive}
        actionIcon={Zap}
        onAction={onViewLive}
      />
    );
  }

  if (failed) {
    return (
      <AppErrorState
        title={SUMMARY_COPY.loadError}
        message={errorMessage}
        onRetry={onRetry}
        retryLabel={SUMMARY_COPY.retry}
      />
    );
  }

  return (
    <View testID="summary-loading" style={styles.loading}>
      <AppSkeleton width={ringSize} height={ringSize} radius={radius.pill} />
      <AppSkeleton height={space[12] * 2} radius={radius.card} />
      <AppSkeleton height={space[12] * 3} radius={radius.card} />
    </View>
  );
};

export default SummaryPending;

const styles = StyleSheet.create({
  loading: { alignItems: 'center', justifyContent: 'center', gap: space[3] },
});
