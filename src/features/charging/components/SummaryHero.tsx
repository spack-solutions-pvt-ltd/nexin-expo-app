import { StyleSheet, View } from 'react-native';

import { CircleCheck } from 'lucide-react-native';
import Animated from 'react-native-reanimated';

import { AppText } from '@/shared/components';

import RadialBars from './RadialBars';

import { icon, space, useTheme } from '@/shared/theme';

import { riseIn } from '@/shared/utils/motion';

import { SUMMARY_COPY } from '../constants/charging.constants';

type SummaryHeroProps = {
  completed: boolean;
  // The end battery % on DC, else null (the ring shows a check).
  batteryEnd: number | null;
  ringSize: number;
  subtitle: string;
};

// The full ring with the end battery (or a check), then the title and where it charged.
const SummaryHero = ({ completed, batteryEnd, ringSize, subtitle }: SummaryHeroProps) => {
  const t = useTheme();

  return (
    <Animated.View entering={riseIn(1)} style={styles.hero}>
      <RadialBars
        progress={batteryEnd !== null ? batteryEnd / 100 : 1}
        size={ringSize}
        tone={completed ? 'success' : 'accent'}
      >
        {batteryEnd !== null ? (
          <View style={styles.battery}>
            <AppText variant="display" tabular numberOfLines={1} adjustsFontSizeToFit>
              {`${batteryEnd}%`}
            </AppText>
            <AppText variant="caption" tone="secondary">
              {SUMMARY_COPY.battery}
            </AppText>
          </View>
        ) : (
          <CircleCheck
            color={completed ? t.colors.successText : t.colors.warningText}
            size={ringSize * 0.28}
            strokeWidth={icon.stroke}
          />
        )}
      </RadialBars>

      <View style={styles.titles}>
        <AppText variant="title3" accessibilityRole="header" align="center">
          {completed ? SUMMARY_COPY.completeTitle : SUMMARY_COPY.stoppedTitle}
        </AppText>
        <AppText variant="caption" tone="secondary" align="center" numberOfLines={2}>
          {subtitle}
        </AppText>
      </View>
    </Animated.View>
  );
};

export default SummaryHero;

const styles = StyleSheet.create({
  hero: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[3],
    paddingVertical: space[2],
  },
  battery: { alignItems: 'center', justifyContent: 'center', gap: space.half },
  titles: { alignItems: 'center', justifyContent: 'center', gap: space[1] },
});
