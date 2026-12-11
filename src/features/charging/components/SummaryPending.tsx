import { StyleSheet, View } from 'react-native';

import { Zap } from 'lucide-react-native';

import { AppEmptyState, AppErrorState, AppSkeleton } from '@/shared/components';

import { radius, space } from '@/shared/theme';

import { SUMMARY_COPY } from '../constants/charging.constants';

type SummaryPendingProps = {
  running: boolean;
  failed: boolean;
  errorMessage: string;
  onRetry: () => void;
  onViewLive: () => void;
};

const SummaryPending = ({
  running,
  failed,
  errorMessage,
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
      <AppSkeleton height={space[12] * 4} radius={radius.card} />
      <AppSkeleton height={space[12] * 5} radius={radius.card} />
    </View>
  );
};

export default SummaryPending;

const styles = StyleSheet.create({
  loading: { alignItems: 'center', justifyContent: 'center', gap: space[3] },
});
