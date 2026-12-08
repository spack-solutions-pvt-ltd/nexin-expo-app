import { StyleSheet, View, useWindowDimensions } from 'react-native';

import { Download } from 'lucide-react-native';

import { AppButton, AppPageHeader, AppScreen } from '@/shared/components';

import PaidCard from '../components/PaidCard';
import SessionTiles from '../components/SessionTiles';
import SummaryHero from '../components/SummaryHero';
import SummaryPending from '../components/SummaryPending';

import { space } from '@/shared/theme';

import { formatPaise, formatRate } from '@/shared/utils/money';

import { CHARGING_HREF, SUMMARY_COPY } from '../constants/charging.constants';
import { useSessionSummary } from '../hooks/useSessionSummary';
import { batteryRange, summaryStats } from '../utils/session';

type SessionSummaryScreenProps = {
  sessionId: string;
};

const RING_MAX = 200;

// Charging Session Summary (BLUEPRINT C4): after a stop, what the session came to. Back and Go
// Back both go home, so the pre-charge screen underneath can't start the charge again.
const SessionSummaryScreen = ({ sessionId }: SessionSummaryScreenProps) => {
  const { width } = useWindowDimensions();
  const screen = useSessionSummary(sessionId);
  const { session } = screen;
  const ring = Math.round(Math.min(RING_MAX, width * 0.48));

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
          ringSize={ring}
          onRetry={screen.retry}
          onViewLive={screen.viewLive}
        />
      </AppScreen>
    );
  }

  const completed = session.state === 'completed';
  const battery = session.isDc ? batteryRange(session) : null;
  const notes = [
    session.ratePaise ? SUMMARY_COPY.rate(formatRate(session.ratePaise)) : null,
    session.taxPercent ? SUMMARY_COPY.gst(String(session.taxPercent)) : null,
  ].filter((note): note is string => note !== null);

  return (
    <AppScreen
      scroll
      wash
      contentStyle={styles.content}
      footer={
        <View style={styles.footer}>
          <AppButton label={SUMMARY_COPY.goBack} onPress={screen.goHome} fullWidth />
          {screen.canDownload ? (
            <AppButton
              label={screen.downloading ? SUMMARY_COPY.downloading : SUMMARY_COPY.downloadReceipt}
              icon={Download}
              variant="secondary"
              onPress={screen.download}
              loading={screen.downloading}
              fullWidth
            />
          ) : null}
        </View>
      }
    >
      {header}

      <SummaryHero
        completed={completed}
        batteryEnd={battery?.end ?? null}
        ringSize={ring}
        subtitle={SUMMARY_COPY.subtitle(
          session.stationName,
          session.chargerName,
          session.powerType,
        )}
      />
      <PaidCard
        paid={formatPaise(session.paidPaise ?? session.spentPaise)}
        notes={notes}
        completed={completed}
      />
      <SessionTiles rows={summaryStats(session)} firstIndex={3} />
    </AppScreen>
  );
};

export default SessionSummaryScreen;

const styles = StyleSheet.create({
  pending: { gap: space[4], paddingTop: space[2] },
  content: { gap: space[3], paddingTop: space[2] },
  footer: { gap: space[2] },
});
