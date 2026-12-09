import { StyleSheet, View } from 'react-native';

import type { LucideIcon } from 'lucide-react-native';
import { Check } from 'lucide-react-native';

import { AppButton, AppText } from '@/shared/components';

import { icon, layout, radius, space, useTheme } from '@/shared/theme';

import type { PermissionResult } from '@/core/permissions';

// Flat card: sunken at rest, tinted with a check once allowed. No shadow.
type PermissionCardProps = {
  icon: LucideIcon;
  title: string;
  description: string;
  status: PermissionResult | null;
  pending: boolean;
  onAllow: () => void;
};

const GLYPH = 22;
const CHECK_BADGE = 22;
const CHECK = 14;

const PermissionCard = ({
  icon: Icon,
  title,
  description,
  status,
  pending,
  onAllow,
}: PermissionCardProps) => {
  const t = useTheme();
  const c = t.colors;
  const granted = status === 'granted';

  return (
    <View style={[styles.card, { backgroundColor: granted ? c.accentSoft : c.surfaceSunken }]}>
      <View style={[styles.row, styles.header]}>
        <View style={[styles.tile, { backgroundColor: granted ? c.accent : c.surface }]}>
          <Icon
            color={granted ? c.onAccent : c.accentText}
            size={GLYPH}
            strokeWidth={icon.stroke}
          />
        </View>
        <View style={[styles.flex, styles.text]}>
          <AppText variant="headline">{title}</AppText>
          <AppText variant="callout" tone="secondary">
            {description}
          </AppText>
        </View>
      </View>
      {granted ? (
        <View style={[styles.row, styles.status]} accessibilityLiveRegion="polite">
          <View style={[styles.check, { backgroundColor: c.accent }]}>
            <Check color={c.onAccent} size={CHECK} strokeWidth={3} />
          </View>
          <AppText variant="subhead" tone="accent">
            Allowed
          </AppText>
        </View>
      ) : (
        <AppButton
          label={status === 'blocked' ? 'Open Settings' : 'Allow'}
          variant="secondary"
          size="medium"
          fullWidth
          loading={pending}
          disabled={status === null}
          onPress={onAllow}
          accessibilityHint={`Allow ${title.toLowerCase()} access`}
        />
      )}
    </View>
  );
};

export default PermissionCard;

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
  tile: {
    width: layout.minTouch,
    height: layout.minTouch,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.control,
  },
  check: {
    width: CHECK_BADGE,
    height: CHECK_BADGE,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
  },
  card: { padding: space[4], gap: space[4], borderRadius: radius.card },
  header: { gap: space[3] },
  text: { gap: space[1] },
  status: { gap: space[2] },
});
