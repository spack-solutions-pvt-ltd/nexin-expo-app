import { StyleSheet, View } from 'react-native';

import Animated from 'react-native-reanimated';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

import { AppText } from '@/shared/components';

import { layout, radius, space, useTheme } from '@/shared/theme';

import { riseIn } from '@/shared/utils/motion';

import { SUMMARY_COPY } from '../constants/charging.constants';

type PaidCardProps = {
  paid: string;
  // Rate and GST lines on the right.
  notes: string[];
  completed: boolean;
};

const GLOW = 0.16;

// The total paid, with a soft glow in the corner (green when completed, amber when stopped).
const PaidCard = ({ paid, notes, completed }: PaidCardProps) => {
  const t = useTheme();
  const glow = completed ? t.colors.success : t.colors.warning;

  return (
    <Animated.View
      entering={riseIn(2)}
      accessible
      accessibilityLabel={`${SUMMARY_COPY.totalPaid}, ${paid}`}
      style={[
        styles.card,
        { borderColor: t.colors.border, backgroundColor: t.colors.surfaceRaised },
      ]}
    >
      <Svg style={StyleSheet.absoluteFill} pointerEvents="none">
        <Defs>
          <RadialGradient id="paid-glow" cx="100%" cy="0%" rx="70%" ry="100%">
            <Stop offset="0" stopColor={glow} stopOpacity={GLOW} />
            <Stop offset="1" stopColor={glow} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#paid-glow)" />
      </Svg>

      <View style={styles.total}>
        <AppText variant="caption" tone="secondary" style={styles.overline}>
          {SUMMARY_COPY.totalPaid}
        </AppText>
        <AppText variant="title1" tabular numberOfLines={1} adjustsFontSizeToFit>
          {paid}
        </AppText>
      </View>
      {notes.length ? (
        <View style={styles.notes}>
          {notes.map(note => (
            <AppText key={note} variant="caption" tone="tertiary" tabular numberOfLines={1}>
              {note}
            </AppText>
          ))}
        </View>
      ) : null}
    </Animated.View>
  );
};

export default PaidCard;

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'hidden',
    gap: space[3],
    paddingHorizontal: space[4],
    paddingVertical: space[4],
    borderRadius: radius.card,
    borderWidth: layout.hairline,
  },
  total: { flex: 1, gap: space[1] / 2 },
  notes: { alignItems: 'flex-end', gap: space[1] / 2 },
  overline: { textTransform: 'uppercase', letterSpacing: 1 },
});
