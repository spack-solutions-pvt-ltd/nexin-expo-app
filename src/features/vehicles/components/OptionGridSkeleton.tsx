import { StyleSheet, View } from 'react-native';

import { AppSkeleton } from '@/shared/components';

import { radius, space } from '@/shared/theme';

// About the height of a loaded option cell, so the grid doesn't jump.
const CELL_HEIGHT = 104;

const OptionGridSkeleton = () => {
  return (
    <View style={styles.grid} accessibilityLabel="Loading">
      {Array.from({ length: 6 }, (_, i) => (
        <View key={i} style={styles.cell}>
          <AppSkeleton height={CELL_HEIGHT} radius={radius.card} />
        </View>
      ))}
    </View>
  );
};

export default OptionGridSkeleton;

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space[3] },
  cell: { width: '47%', flexGrow: 1, justifyContent: 'flex-start' },
});
