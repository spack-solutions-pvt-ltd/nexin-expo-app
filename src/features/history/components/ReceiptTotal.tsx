import { StyleSheet, View } from 'react-native';

import { AppText } from '@/shared/components';

import { radius, space, useTheme } from '@/shared/theme';

type ReceiptTotalProps = {
  label: string;
  value: string;
};

const ReceiptTotal = ({ label, value }: ReceiptTotalProps) => {
  const t = useTheme();

  return (
    <View
      accessible
      accessibilityLabel={`${label}, ${value}`}
      style={[styles.total, { backgroundColor: t.colors.surfaceSunken }]}
    >
      <AppText variant="subhead" style={{ fontFamily: t.type.headline.fontFamily }}>
        {label}
      </AppText>
      <AppText variant="title2" tabular numberOfLines={1} adjustsFontSizeToFit style={styles.value}>
        {value}
      </AppText>
    </View>
  );
};

export default ReceiptTotal;

const styles = StyleSheet.create({
  total: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space[3],
    marginTop: space[3],
    paddingHorizontal: space[4],
    paddingVertical: space[3],
    borderRadius: radius.control,
  },
  value: { flexShrink: 1 },
});
