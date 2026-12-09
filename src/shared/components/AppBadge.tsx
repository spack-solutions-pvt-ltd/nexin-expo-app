import { StyleSheet, View } from 'react-native';

import AppText from './AppText';

import { radius, space, useTheme } from '@/shared/theme';

export type AppBadgeProps = {
  label: string | number;
  tone?: 'accent' | 'neutral' | 'danger';
};

const AppBadge = ({ label, tone = 'accent' }: AppBadgeProps) => {
  const t = useTheme();
  const c = t.colors;
  const palette = {
    accent: { bg: c.accent, fg: c.onAccent },
    neutral: { bg: c.surfaceSunken, fg: c.textSecondary },
    danger: { bg: c.danger, fg: c.onDanger },
  }[tone];

  return (
    <View style={[styles.badge, { backgroundColor: palette.bg }]}>
      <AppText variant="caption" tabular style={{ color: palette.fg }}>
        {label}
      </AppText>
    </View>
  );
};

export default AppBadge;

// A one-digit badge is a circle; longer counts grow into a pill.
const SIZE = 20;

const styles = StyleSheet.create({
  badge: {
    minWidth: SIZE,
    height: SIZE,
    paddingHorizontal: space[2],
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'flex-start',
  },
});
