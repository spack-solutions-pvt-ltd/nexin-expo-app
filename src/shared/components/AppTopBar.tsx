import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import type { Href } from 'expo-router';
import Animated from 'react-native-reanimated';

import AppBackButton from './AppBackButton';
import AppText from './AppText';

import { space, useTheme } from '@/shared/theme';

import { riseIn } from '@/shared/utils/motion';

export type AppTopBarProps = {
  title: string;
  subtitle?: string | null;
  fallbackHref: Href;
  // Replaces plain back; Android back runs it too.
  onBack?: () => void;
  // Right side, e.g. an AppIconButton; an empty slot keeps the title centred.
  action?: ReactNode;
};

// The back and action buttons are both this wide.
const SIDE = 40;

// One row: back, a centred title, an action.
const AppTopBar = ({ title, subtitle, fallbackHref, onBack, action }: AppTopBarProps) => {
  const t = useTheme();

  return (
    <Animated.View entering={riseIn(0)} style={styles.bar}>
      <AppBackButton fallbackHref={fallbackHref} onPress={onBack} hardwareBack={!!onBack} />
      <View style={styles.titles}>
        <AppText
          variant="subhead"
          align="center"
          numberOfLines={1}
          accessibilityRole="header"
          style={{ fontFamily: t.type.headline.fontFamily }}
        >
          {title}
        </AppText>
        {subtitle ? (
          <AppText variant="caption" tone="secondary" align="center" numberOfLines={1}>
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {action ?? <View style={styles.side} />}
    </Animated.View>
  );
};

export default AppTopBar;

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', gap: space[2] },
  titles: { flex: 1, gap: space.half },
  side: { width: SIDE, height: SIDE },
});
