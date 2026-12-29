import { StyleSheet, useWindowDimensions } from 'react-native';

import { Download } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppIconButton, AppPageHeader, AppScreen, AppTopBar } from '@/shared/components';

import SummaryPending from '../components/SummaryPending';
import { SessionReceipt } from '@/features/history';

import { space } from '@/shared/theme';

import { CHARGING_HREF, SUMMARY_COPY } from '../constants/charging.constants';
import { useSessionSummary } from '../hooks/useSessionSummary';
import { toSessionReceipt } from '../utils/receipt';

const FULL_RECEIPT_HEIGHT = 700;
const TOP_BAR_HEIGHT = 56;

type SessionSummaryScreenProps = {
  sessionId: string;
};

const SessionSummaryScreen = ({ sessionId }: SessionSummaryScreenProps) => {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const bottom = Math.max(insets.bottom, space[4]);
  const compact = height - insets.top - TOP_BAR_HEIGHT - bottom < FULL_RECEIPT_HEIGHT;
  const screen = useSessionSummary(sessionId);
  const { session } = screen;

  const header = (
    <AppPageHeader
      title={SUMMARY_COPY.title}
      fallbackHref={CHARGING_HREF.map}
      onBack={screen.goHome}
    />
  );

  if (!session || screen.running) {
    return (
      <AppScreen scroll wash contentStyle={styles.pending}>
        {header}
        <SummaryPending
          running={screen.running}
          failed={screen.failed}
          errorMessage={screen.errorMessage}
          onRetry={screen.retry}
          onViewLive={screen.viewLive}
        />
      </AppScreen>
    );
  }

  return (
    <AppScreen
      scroll
      wash
      header={
        <AppTopBar
          title={SUMMARY_COPY.title}
          fallbackHref={CHARGING_HREF.map}
          onBack={screen.goHome}
          action={
            screen.canDownload ? (
              <AppIconButton
                icon={Download}
                label={screen.downloading ? SUMMARY_COPY.downloading : SUMMARY_COPY.downloadReceipt}
                onPress={screen.download}
                loading={screen.downloading}
              />
            ) : null
          }
        />
      }
      contentStyle={[styles.receipt, { paddingBottom: bottom }]}
    >
      <SessionReceipt receipt={toSessionReceipt(session)} fill compact={compact} />
    </AppScreen>
  );
};

export default SessionSummaryScreen;

const styles = StyleSheet.create({
  pending: { gap: space[4], paddingTop: space[2] },
  receipt: { flexGrow: 1, paddingTop: space[1] },
});
