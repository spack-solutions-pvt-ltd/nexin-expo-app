import { StyleSheet, View } from 'react-native';

import { Zap } from 'lucide-react-native';

import { AppStatusChip, AppText, type AppStatusChipProps } from '@/shared/components';

import { radius, space, useTheme } from '@/shared/theme';

import { RECEIPT_COPY } from '../constants/history.constants';

type ReceiptHeaderProps = {
  title: string | null;
  status: string;
  tone: NonNullable<AppStatusChipProps['tone']>;
};

// The bolt badge and its icon.
const BADGE = 44;
const BADGE_ICON = 22;

const ReceiptHeader = ({ title, status, tone }: ReceiptHeaderProps) => {
  const t = useTheme();

  return (
    <View style={styles.header}>
      <View style={[styles.badge, { backgroundColor: t.colors.accentSoft }]}>
        <Zap color={t.colors.accentText} size={BADGE_ICON} strokeWidth={t.icon.stroke} />
      </View>
      {title ? (
        <AppText variant="headline" align="center" numberOfLines={1} accessibilityRole="header">
          {title}
        </AppText>
      ) : null}
      <AppText variant="caption" tone="secondary" style={styles.overline}>
        {RECEIPT_COPY.overline}
      </AppText>
      <View style={styles.chip}>
        <AppStatusChip label={status} tone={tone} />
      </View>
    </View>
  );
};

export default ReceiptHeader;

const styles = StyleSheet.create({
  header: { alignItems: 'center', gap: space[1] },
  badge: {
    width: BADGE,
    height: BADGE,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: space[1],
  },
  overline: { textTransform: 'uppercase', letterSpacing: 1 },
  chip: { marginTop: space[1] },
});
