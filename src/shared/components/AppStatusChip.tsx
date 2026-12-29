import { StyleSheet, View } from 'react-native';

import AppStatusDot from './AppStatusDot';
import AppText from './AppText';

import { space, useTheme } from '@/shared/theme';

import type { ConnectorStatus } from '@brand/schema';

export type StatusTone = 'success' | 'warning' | 'danger' | 'neutral' | 'accent';

export type AppStatusChipProps = {
  label: string;
  tone?: StatusTone;
  connector?: ConnectorStatus;
  // Any dot colour; the label then stays in the primary text colour.
  color?: string;
};

// The app's one status look: a square dot and the label in the status colour, no badge.
const AppStatusChip = ({ label, tone = 'neutral', connector, color }: AppStatusChipProps) => {
  const t = useTheme();
  const c = t.colors;
  const tones = {
    success: { dot: c.success, fg: c.successText },
    warning: { dot: c.warning, fg: c.warningText },
    danger: { dot: c.danger, fg: c.dangerText },
    accent: { dot: c.accent, fg: c.accentText },
    neutral: { dot: c.textTertiary, fg: c.textSecondary },
  };
  const toneColors = tones[tone];
  const custom = color ?? (connector ? c.connector[connector] : undefined);
  const dot = custom ?? toneColors.dot;
  const fg = custom ? c.textPrimary : toneColors.fg;

  return (
    <View accessibilityLabel={label} style={styles.chip}>
      <AppStatusDot color={dot} />
      <AppText variant="caption" style={{ color: fg, fontFamily: t.type.headline.fontFamily }}>
        {label}
      </AppText>
    </View>
  );
};

export default AppStatusChip;

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: space[1] + space.half,
  },
});
