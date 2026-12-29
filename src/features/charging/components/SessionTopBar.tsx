import { StyleSheet, View } from 'react-native';

import { ChevronLeft } from 'lucide-react-native';

import { AppPressable, AppStatusDot, AppText } from '@/shared/components';

import { icon, layout, radius, space, useTheme } from '@/shared/theme';

import { SESSION_COPY } from '../constants/charging.constants';
import type { SessionChip } from '../hooks/useActiveSession';

type SessionTopBarProps = {
  title: string;
  subtitle: string | null;
  chip: SessionChip | null;
  onBack: () => void;
};

// Solid surfaces, no blur, so Android matches iOS.
const SessionTopBar = ({ title, subtitle, chip, onBack }: SessionTopBarProps) => {
  const t = useTheme();
  const look = chip
    ? {
        charging: {
          dot: t.colors.accent,
          ink: t.colors.accentText,
          label: SESSION_COPY.live,
        },
        reconnecting: {
          dot: t.colors.warning,
          ink: t.colors.warningText,
          label: SESSION_COPY.reconnecting,
        },
        stopping: {
          dot: t.colors.warning,
          ink: t.colors.warningText,
          label: SESSION_COPY.stopping,
        },
        completed: {
          dot: t.colors.success,
          ink: t.colors.successText,
          label: SESSION_COPY.completed,
        },
        stopped: {
          dot: t.colors.danger,
          ink: t.colors.dangerText,
          label: SESSION_COPY.failed,
        },
      }[chip]
    : null;

  return (
    <View style={[styles.row, styles.bar]}>
      <AppPressable
        onPress={onBack}
        feedback="scale"
        haptic="light"
        accessibilityRole="button"
        accessibilityLabel="Back"
        style={[
          styles.center,
          styles.back,
          {
            borderColor: t.colors.border,
            backgroundColor: t.colors.surfaceRaised,
          },
        ]}
      >
        <ChevronLeft color={t.colors.textPrimary} size={icon.nav} strokeWidth={icon.stroke} />
      </AppPressable>

      <View style={[styles.grow, styles.tight]}>
        <AppText
          variant="headline"
          numberOfLines={1}
          ellipsizeMode="tail"
          accessibilityRole="header"
        >
          {title}
        </AppText>
        {subtitle ? (
          <AppText variant="caption" tone="secondary" numberOfLines={1}>
            {subtitle}
          </AppText>
        ) : null}
      </View>

      {look ? (
        <View accessible accessibilityLabel={look.label} style={[styles.row, styles.chip]}>
          <AppStatusDot color={look.dot} />
          <AppText
            variant="caption"
            style={{ color: look.ink, fontFamily: t.type.headline.fontFamily }}
          >
            {look.label}
          </AppText>
        </View>
      ) : null}
    </View>
  );
};

export default SessionTopBar;

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  center: { alignItems: 'center', justifyContent: 'center' },
  grow: { flex: 1 },
  bar: { gap: space[3] },
  back: {
    width: layout.minTouch,
    height: layout.minTouch,
    borderRadius: radius.pill,
    borderWidth: layout.hairline,
  },
  tight: { gap: space.half },
  chip: { gap: space[1] + space.half },
});
