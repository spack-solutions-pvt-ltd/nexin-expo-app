import { StyleSheet, View } from 'react-native';

import { ScanLine } from 'lucide-react-native';

import { AppButton, AppCard, AppText } from '@/shared/components';

import { icon, radius, space, useTheme } from '@/shared/theme';

import { SCANNER_COPY } from '../constants/charging.constants';

type InvalidQrCardProps = {
  onScanAgain: () => void;
};

const InvalidQrCard = ({ onScanAgain }: InvalidQrCardProps) => {
  const t = useTheme();

  return (
    <AppCard elevation="elevated" style={styles.card}>
      <View style={[styles.row, styles.message]} accessibilityRole="alert">
        <View style={[styles.icon, styles.pill, { backgroundColor: t.colors.warningSoft }]}>
          <ScanLine color={t.colors.warningText} size={icon.control} strokeWidth={icon.stroke} />
        </View>
        <View style={[styles.grow, styles.tight]}>
          <AppText variant="headline">{SCANNER_COPY.invalidTitle}</AppText>
          <AppText variant="callout" tone="secondary">
            {SCANNER_COPY.invalidBody}
          </AppText>
        </View>
      </View>
      <AppButton label={SCANNER_COPY.scanAgain} onPress={onScanAgain} fullWidth />
    </AppCard>
  );
};

export default InvalidQrCard;

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start' },
  grow: { flex: 1 },
  icon: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  card: { gap: space[4] },
  message: { gap: space[3] },
  pill: { borderRadius: radius.pill },
  tight: { gap: space.half },
});
