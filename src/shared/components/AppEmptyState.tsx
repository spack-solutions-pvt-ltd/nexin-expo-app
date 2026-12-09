import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import type { LucideIcon } from 'lucide-react-native';

import AppPressable from './AppPressable';
import AppText from './AppText';

import { icon, radius, space, useTheme } from '@/shared/theme';

// The round icon badge above the title, and the glyph inside it.
const BADGE = 64;
const GLYPH = 28;

export type AppEmptyStateProps = {
  icon: LucideIcon;
  title: string;
  description?: string;
  actionLabel?: string;
  // Shown before the label in the dark action pill.
  actionIcon?: LucideIcon;
  onAction?: () => void;
  // A custom action (e.g. a compact pill) in place of the default button.
  action?: ReactNode;
};

const AppEmptyState = ({
  icon: Icon,
  title,
  description,
  actionLabel,
  actionIcon: ActionIcon,
  onAction,
  action,
}: AppEmptyStateProps) => {
  const t = useTheme();

  return (
    <View style={styles.wrap}>
      <View style={[styles.badge, { backgroundColor: t.colors.accentSoft }]}>
        <Icon color={t.colors.accentText} size={GLYPH} strokeWidth={icon.stroke} />
      </View>
      <AppText variant="headline" align="center" numberOfLines={1}>
        {title}
      </AppText>
      {description ? (
        <AppText variant="callout" tone="secondary" align="center">
          {description}
        </AppText>
      ) : null}
      {action ? <View style={styles.action}>{action}</View> : null}
      {!action && actionLabel && onAction ? (
        <AppPressable
          onPress={onAction}
          feedback="opacity"
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          style={[styles.pill, { backgroundColor: t.colors.textPrimary }]}
        >
          {ActionIcon ? (
            <ActionIcon color={t.colors.surface} size={icon.meta} strokeWidth={icon.stroke} />
          ) : null}
          <AppText
            variant="subhead"
            style={{ color: t.colors.surface, fontFamily: t.type.headline.fontFamily }}
          >
            {actionLabel}
          </AppText>
        </AppPressable>
      ) : null}
    </View>
  );
};

export default AppEmptyState;

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    paddingVertical: space[8],
    paddingHorizontal: space[4],
    gap: space[3],
  },
  badge: {
    width: BADGE,
    height: BADGE,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: space[1],
  },
  action: { marginTop: space[1] },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[1] + space.half,
    height: space[8] + space[1],
    paddingHorizontal: space[4],
    marginTop: space[1],
    borderRadius: radius.pill,
  },
});
