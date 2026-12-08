import { StyleSheet, View, useWindowDimensions } from 'react-native';

import { AppSkeleton } from '@/shared/components';

import { radius, space } from '@/shared/theme';

const SessionLoading = () => {
  const { width } = useWindowDimensions();

  return (
    <View testID="session-loading" style={[styles.grow, styles.gap]}>
      <View style={[styles.grow, styles.center]}>
        <AppSkeleton width={width * 0.55} height={width * 0.55} radius={radius.pill} />
      </View>
      {[0, 1].map(i => (
        <View key={i} style={[styles.row, styles.grow, styles.gap]}>
          <AppSkeleton width={0} height={0} radius={radius.card} style={styles.grow} />
          <AppSkeleton width={0} height={0} radius={radius.card} style={styles.grow} />
        </View>
      ))}
    </View>
  );
};

export default SessionLoading;

const styles = StyleSheet.create({
  grow: { flex: 1 },
  gap: { gap: space[2] },
  row: { flexDirection: 'row', alignItems: 'center' },
  center: { alignItems: 'center', justifyContent: 'center' },
});
