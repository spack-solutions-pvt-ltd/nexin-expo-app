import { StyleSheet, View } from 'react-native';

import Animated from 'react-native-reanimated';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

import { AppText } from '@/shared/components';

import { layout, radius, space, useTheme, withAlpha } from '@/shared/theme';

import { riseIn } from '@/shared/utils/motion';

import { HISTORY_COPY, INVOICE_COPY, STATUS_COPY } from '../constants/history.constants';
import type { SessionStatus } from '../types/history.types';

type ReceiptCardProps = {
  id: string;
  status: SessionStatus | null;
  stationName: string | null;
  dateTime: string | null;
  total: string | null;
  transactionId: string | null;
};

const GLOW = 0.14;
const DOT = 8;

// The top of the invoice: status, station and date, the total, and the session id, with a glow
// in the status colour.
const ReceiptCard = ({
  id,
  status,
  stationName,
  dateTime,
  total,
  transactionId,
}: ReceiptCardProps) => {
  const t = useTheme();
  const tones = {
    active: { dot: t.colors.accent, ink: t.colors.accentText },
    failed: { dot: t.colors.danger, ink: t.colors.dangerText },
    completed: { dot: t.colors.success, ink: t.colors.successText },
  };
  const tone = tones[status ?? 'completed'];
  const bold = { fontFamily: t.type.headline.fontFamily };

  return (
    <Animated.View
      entering={riseIn(1)}
      style={[
        styles.card,
        { borderColor: t.colors.border, backgroundColor: t.colors.surfaceRaised },
      ]}
    >
      <Svg style={StyleSheet.absoluteFill} pointerEvents="none">
        <Defs>
          <RadialGradient id={`invoice-glow-${id}`} cx="100%" cy="0%" rx="60%" ry="90%">
            <Stop offset="0" stopColor={tone.dot} stopOpacity={GLOW} />
            <Stop offset="1" stopColor={tone.dot} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill={`url(#invoice-glow-${id})`} />
      </Svg>

      <View style={styles.status}>
        <View
          style={[
            styles.dot,
            {
              backgroundColor: tone.dot,
              boxShadow: `0 0 6px 1px ${withAlpha(tone.dot, 0.55)}`,
            },
          ]}
        />
        <AppText variant="caption" style={[bold, { color: tone.ink }]}>
          {status ? STATUS_COPY[status] : STATUS_COPY.completed}
        </AppText>
      </View>

      <View style={styles.station}>
        <AppText variant="subhead" numberOfLines={2} style={bold}>
          {stationName || HISTORY_COPY.unknownStation}
        </AppText>
        {dateTime ? (
          <AppText variant="caption" tone="secondary" tabular>
            {dateTime}
          </AppText>
        ) : null}
      </View>

      <View style={styles.totalRow}>
        <View>
          <AppText variant="caption" tone="secondary">
            {INVOICE_COPY.totalPaid}
          </AppText>
          <AppText variant="title2" tabular>
            {total ?? '—'}
          </AppText>
        </View>
        {transactionId ? (
          <View style={[styles.sessionId, { backgroundColor: t.colors.surfaceSunken }]}>
            <AppText variant="caption" tone="secondary">
              {INVOICE_COPY.sessionId}
            </AppText>
            <AppText variant="caption" tabular style={bold}>
              {transactionId}
            </AppText>
          </View>
        ) : null}
      </View>
    </Animated.View>
  );
};

export default ReceiptCard;

const styles = StyleSheet.create({
  card: {
    overflow: 'hidden',
    gap: space[3],
    padding: space[4],
    borderRadius: radius.card,
    borderWidth: layout.hairline,
  },
  status: { flexDirection: 'row', alignItems: 'center', gap: space[2] },
  dot: { width: DOT, height: DOT, borderRadius: radius.pill },
  station: { gap: space[1] / 2 },
  totalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space[3],
  },
  sessionId: {
    alignItems: 'flex-end',
    paddingHorizontal: space[2],
    paddingVertical: space[1],
    borderRadius: radius.control,
  },
});
