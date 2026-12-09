import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

import { useSafeAreaInsets } from 'react-native-safe-area-context';

import AutoChargeSheet from '../components/AutoChargeSheet';
import SessionBody from '../components/SessionBody';
import SessionFooter from '../components/SessionFooter';
import SessionTopBar from '../components/SessionTopBar';
import StopSheet from '../components/StopSheet';

import { layout, space, useTheme } from '@/shared/theme';

import { brand } from '@/core/config';
import { formatPaise } from '@/shared/utils/money';

import { SESSION_COPY } from '../constants/charging.constants';
import { useActiveSession } from '../hooks/useActiveSession';
import { useAutoCharge } from '../hooks/useAutoCharge';
import { formatKwh, ringCenter, sessionTiles } from '../utils/session';

type ActiveChargingScreenProps = {
  sessionId: string;
};

// Fills the screen with no scrolling: a circular bar with the charging percentage in the middle
// takes the spare height, centred; the session's values sit under it as compact cards, two to a
// row.
const ActiveChargingScreen = ({ sessionId }: ActiveChargingScreenProps) => {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const live = useActiveSession(sessionId);
  const { session, stop } = live;
  const autoCharge = useAutoCharge(session, live.retry);

  const center = session ? ringCenter(session, live.limit) : null;
  const rows = session ? sessionTiles(session, live.limit, live.now, brand.locale) : [];
  const connector = live.limit?.connectorId
    ? SESSION_COPY.connector(live.limit.connectorId)
    : session?.portType;
  const subtitle = session ? [session.chargerName, connector].filter(Boolean).join(' · ') : null;

  return (
    <View style={[styles.flex, { backgroundColor: t.colors.bg, paddingTop: insets.top }]}>
      <View style={styles.top}>
        <SessionTopBar
          title={session?.stationName || SESSION_COPY.title}
          subtitle={subtitle}
          chip={session ? live.chip : null}
          onBack={live.goBack}
        />
      </View>

      <ScrollView
        testID="screen-scroll"
        style={styles.flex}
        // The content fits the screen, so it doesn't scroll; pulling down still refreshes.
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={live.refreshing}
            onRefresh={live.refresh}
            tintColor={t.colors.accentText}
            colors={[t.colors.accentText]}
            progressBackgroundColor={t.colors.surfaceRaised}
          />
        }
      >
        <SessionBody
          failed={live.failed}
          errorMessage={live.errorMessage}
          onRetry={live.retry}
          center={center}
          rows={rows}
          live={live.live}
        />
      </ScrollView>

      {session ? (
        <View
          style={[
            styles.footer,
            {
              paddingBottom: Math.max(insets.bottom, space[3]),
              borderTopColor: t.colors.border,
              backgroundColor: t.colors.bg,
            },
          ]}
        >
          <SessionFooter
            live={live.live}
            connected={live.connected}
            stopPhase={stop.phase}
            canStop={stop.canStop}
            autoCharge={autoCharge.available}
            onAutoCharge={autoCharge.show}
            onStop={stop.ask}
            onRetryStop={stop.retry}
            onDone={live.done}
          />
        </View>
      ) : null}

      {session ? (
        <StopSheet
          open={stop.phase === 'confirm'}
          amount={formatPaise(session.spentPaise)}
          kwh={formatKwh(session.kwh)}
          onConfirm={stop.confirm}
          onClose={stop.cancel}
        />
      ) : null}

      <AutoChargeSheet
        open={autoCharge.open}
        vehicles={autoCharge.vehicles}
        loading={autoCharge.loading}
        picked={autoCharge.picked}
        linking={autoCharge.linking}
        onPick={autoCharge.pick}
        onAddNew={autoCharge.addNew}
        onConfirm={autoCharge.confirm}
        onClose={autoCharge.close}
      />
    </View>
  );
};

export default ActiveChargingScreen;

const styles = StyleSheet.create({
  flex: { flex: 1 },
  top: { paddingHorizontal: layout.screenPadding, paddingVertical: space[2] },
  content: {
    flexGrow: 1,
    paddingHorizontal: layout.screenPadding,
    paddingTop: space[1],
    paddingBottom: space[3],
  },
  footer: {
    paddingTop: space[3],
    paddingHorizontal: layout.screenPadding,
    borderTopWidth: layout.hairline,
  },
});
