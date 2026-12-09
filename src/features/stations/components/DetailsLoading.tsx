import { StyleSheet, View } from 'react-native';

import { AppSkeleton } from '@/shared/components';

import { layout, radius, space, useTheme } from '@/shared/theme';

type DetailsLoadingProps = {
  heroHeight: number;
};

// The hero, title and cards as skeletons while the station loads.
const DetailsLoading = ({ heroHeight }: DetailsLoadingProps) => {
  const t = useTheme();

  return (
    <>
      <View testID="station-details-loading">
        <AppSkeleton height={heroHeight} radius={radius.sheet} />
      </View>
      <View style={styles.body}>
        <AppSkeleton width="70%" height={Number(t.type.display.lineHeight)} />
        <AppSkeleton height={space[12] * 3} radius={radius.sheet} />
        <AppSkeleton height={space[12] * 2} radius={radius.card} />
        <AppSkeleton height={space[12] * 4} radius={radius.sheet} />
      </View>
    </>
  );
};

export default DetailsLoading;

const styles = StyleSheet.create({
  body: { gap: space[3], padding: layout.screenPadding },
});
