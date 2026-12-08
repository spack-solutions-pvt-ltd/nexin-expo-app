import { StyleSheet, View } from 'react-native';

import { AppText } from '@/shared/components';

import { radius, space, useTheme } from '@/shared/theme';

type BreakdownRowProps = {
  label: string;
  value: string;
  badge?: string;
  strong?: boolean;
  tone?: 'primary' | 'success';
};

const BreakdownRow = ({ label, value, badge, strong, tone = 'primary' }: BreakdownRowProps) => {
  const t = useTheme();

  return (
    <View style={styles.row}>
      <AppText variant={strong ? 'subhead' : 'caption'} tone={strong ? 'primary' : 'secondary'}>
        {label}
      </AppText>
      {badge ? (
        <View style={[styles.badge, { backgroundColor: t.colors.accentSoft }]}>
          <AppText variant="caption" tone="accent">
            {badge}
          </AppText>
        </View>
      ) : null}
      <View style={styles.grow} />
      <AppText
        variant="subhead"
        tabular
        style={[
          { fontFamily: t.type.headline.fontFamily },
          tone === 'success' && { color: t.colors.successText },
        ]}
      >
        {value}
      </AppText>
    </View>
  );
};

export default BreakdownRow;

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space[2] },
  badge: {
    paddingHorizontal: space[2],
    paddingVertical: space[1] / 2,
    borderRadius: radius.pill,
  },
  grow: { flex: 1 },
});
