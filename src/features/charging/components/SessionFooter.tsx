import { StyleSheet, View } from 'react-native';

import { Zap } from 'lucide-react-native';

import { AppButton, AppNotice, AppText } from '@/shared/components';

import { space } from '@/shared/theme';

import { AUTO_CHARGE_COPY, SESSION_COPY, STOP_COPY } from '../constants/charging.constants';
import type { StopPhase } from '../hooks/useStopCharging';

type SessionFooterProps = {
  live: boolean;
  connected: boolean;
  stopPhase: StopPhase;
  canStop: boolean;
  autoCharge: boolean;
  onAutoCharge: () => void;
  onStop: () => void;
  onRetryStop: () => void;
  onDone: () => void;
};

// Pinned under the session: Stop while live, Try again once a stop is slow, Done once it ended.
const SessionFooter = ({
  live,
  connected,
  stopPhase,
  canStop,
  autoCharge,
  onAutoCharge,
  onStop,
  onRetryStop,
  onDone,
}: SessionFooterProps) => {
  const autoChargeButton = autoCharge ? (
    <AppButton
      label={AUTO_CHARGE_COPY.button}
      icon={Zap}
      variant="secondary"
      onPress={onAutoCharge}
      fullWidth
    />
  ) : null;

  if (!live) {
    return (
      <View style={styles.gap}>
        {autoChargeButton}
        <AppButton label={STOP_COPY.done} onPress={onDone} fullWidth />
      </View>
    );
  }

  if (stopPhase === 'slow') {
    return (
      <View style={styles.slow}>
        <AppNotice tone="warning" title={STOP_COPY.slowTitle} body={STOP_COPY.slowBody} alert />
        <AppButton label={STOP_COPY.retry} onPress={onRetryStop} fullWidth />
      </View>
    );
  }

  return (
    <View style={styles.gap}>
      {autoChargeButton}
      <AppButton
        label={stopPhase === 'stopping' ? STOP_COPY.stopping : STOP_COPY.stop}
        variant="dangerOutline"
        loading={stopPhase === 'stopping'}
        disabled={!canStop}
        onPress={onStop}
        fullWidth
      />
      <AppText variant="caption" tone="tertiary" align="center">
        {connected ? SESSION_COPY.liveNote : SESSION_COPY.reconnectingNote}
      </AppText>
    </View>
  );
};

export default SessionFooter;

const styles = StyleSheet.create({
  gap: { gap: space[2] },
  slow: { gap: space[3] },
});
