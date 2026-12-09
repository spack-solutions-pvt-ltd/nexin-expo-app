import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import type { LucideIcon } from 'lucide-react-native';
import { ChevronRight } from 'lucide-react-native';

import AppPressable from './AppPressable';
import AppText from './AppText';

import { icon, radius, space, useTheme } from '@/shared/theme';

import type { HapticKind } from '@/shared/utils/haptics';

export const LIST_ICON_BOX = 32;
// Row heights with and without a subtitle, and the glyph in the icon circle.
const ROW_HEIGHT = 52;
const ROW_HEIGHT_TALL = 64;
const GLYPH = 18;

export type AppListRowProps = {
  title: string;
  subtitle?: string;
  icon?: LucideIcon;
  iconTone?: 'accent' | 'neutral' | 'danger';
  value?: string;
  trailing?: ReactNode;
  chevron?: boolean;
  destructive?: boolean;
  onPress?: () => void;
  haptic?: HapticKind | false;
  accessibilityHint?: string;
};

const AppListRow = ({
  title,
  subtitle,
  icon: Icon,
  iconTone = 'accent',
  value,
  trailing,
  chevron,
  destructive,
  onPress,
  haptic = 'selection',
  accessibilityHint,
}: AppListRowProps) => {
  const t = useTheme();
  const c = t.colors;
  const tone = destructive ? 'danger' : iconTone;
  const iconColors = {
    accent: { bg: c.accentSoft, fg: c.accentText },
    neutral: { bg: c.surfaceSunken, fg: c.textSecondary },
    danger: { bg: c.dangerSoft, fg: c.dangerText },
  }[tone];
  const showChevron = chevron ?? (!!onPress && !trailing);

  const content = (
    <View style={[styles.row, subtitle ? styles.tall : styles.short]}>
      {Icon ? (
        <View style={[styles.icon, { backgroundColor: iconColors.bg }]}>
          <Icon color={iconColors.fg} size={GLYPH} strokeWidth={icon.stroke} />
        </View>
      ) : null}
      <View style={styles.text}>
        <AppText variant="body" tone={destructive ? 'danger' : 'primary'} numberOfLines={1}>
          {title}
        </AppText>
        {subtitle ? (
          <AppText variant="subhead" tone="secondary" numberOfLines={2}>
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {trailing ??
        (value ? (
          <AppText variant="callout" tone="secondary" tabular numberOfLines={1}>
            {value}
          </AppText>
        ) : null)}
      {showChevron ? (
        <ChevronRight color={c.textTertiary} size={icon.control} strokeWidth={icon.stroke} />
      ) : null}
    </View>
  );

  if (!onPress) return content;

  return (
    <AppPressable
      onPress={onPress}
      haptic={haptic}
      feedback="opacity"
      accessibilityLabel={subtitle ? `${title}, ${subtitle}` : title}
      accessibilityHint={accessibilityHint}
    >
      {content}
    </AppPressable>
  );
};

export default AppListRow;

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: space[4],
    paddingVertical: space[3],
    gap: space[3],
  },
  short: { minHeight: ROW_HEIGHT },
  tall: { minHeight: ROW_HEIGHT_TALL },
  icon: {
    width: LIST_ICON_BOX,
    height: LIST_ICON_BOX,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { flex: 1, gap: space.half },
});
