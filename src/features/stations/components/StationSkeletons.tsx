import { StyleSheet, View } from 'react-native';

import { AppSkeleton } from '@/shared/components';

import { radius, space } from '@/shared/theme';

type StationSkeletonsProps = {
  count: number;
};

const CARD_HEIGHT = space[12] * 2 + space[8];

const StationSkeletons = ({ count }: StationSkeletonsProps) => (
  <View style={styles.list}>
    {Array.from({ length: count }, (_, index) => (
      <AppSkeleton key={index} height={CARD_HEIGHT} radius={radius.card} />
    ))}
  </View>
);

export default StationSkeletons;

const styles = StyleSheet.create({
  list: { gap: space[3] },
});
