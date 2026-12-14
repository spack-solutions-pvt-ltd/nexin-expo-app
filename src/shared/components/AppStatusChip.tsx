import { StyleSheet, View } from 'react-native';

import AppText from './AppText';

import { radius, space, useTheme, withAlpha } from '@/shared/theme';

import type { ConnectorStatus } from '@brand/schema';

export type StatusTone = 'success' | 'warning' | 'danger' | 'neutral' | 'accent';

export type AppStatusChipProps = {
  label: string;
  tone?: StatusTone;
  connector?: ConnectorStatus;
  // Any dot colour, tinted the same way as a connector colour.
  color?: string;
};

const AppStatusChip = ({ label, tone = 'neutral', connector, color }: AppStatusChipProps) => {
  const t = useTheme();
  const c = t.colors;
  const tones = {
    success: { bg: c.successSoft, dot: c.success, fg: c.successText },
    warning: { bg: c.warningSoft, dot: c.warning, fg: c.warningText },
    danger: { bg: c.dangerSoft, dot: c.danger, fg: c.dangerText },
    accent: { bg: c.accentSoft, dot: c.accent, fg: c.accentText },
    neutral: { bg: c.surfaceSunken, dot: c.textTertiary, fg: c.textSecondary },
  };
  const toneColors = tones[tone];
  const custom = color ?? (connector ? c.connector[connector] : undefined);
  const dot = custom ?? toneColors.dot;
  const bg = custom ? withAlpha(dot, t.scheme === 'light' ? 0.12 : 0.22) : toneColors.bg;
  const fg = custom ? c.textPrimary : toneColors.fg;

  return (
    <View accessibilityLabel={label} style={[styles.chip, { backgroundColor: bg }]}>
      <View style={[styles.dot, { backgroundColor: dot }]} />
      <AppText variant="caption" style={{ color: fg }}>
        {label}
      </AppText>
    </View>
  );
};

export default AppStatusChip;

const CHIP_HEIGHT = 28;
const DOT = 8;

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: space[2],
    paddingHorizontal: space[3],
    height: CHIP_HEIGHT,
    borderRadius: radius.pill,
  },
  dot: { width: DOT, height: DOT, borderRadius: DOT / 2 },
});
