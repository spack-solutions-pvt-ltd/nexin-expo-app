import { View } from 'react-native';

import { AppSkeleton } from '@/shared/components';

import { useTheme } from '@/shared/theme';

type DetailsLoadingProps = {
  heroHeight: number;
};

// The hero, title and cards as skeletons while the station loads.
const DetailsLoading = ({ heroHeight }: DetailsLoadingProps) => {
  const t = useTheme();

  return (
    <>
      <View testID="station-details-loading">
        <AppSkeleton height={heroHeight} radius={t.radius.sheet} />
      </View>
      <View style={{ gap: t.space[3], padding: t.layout.screenPadding }}>
        <AppSkeleton width="70%" height={Number(t.type.display.lineHeight)} />
        <AppSkeleton height={t.space[12] * 3} radius={t.radius.sheet} />
        <AppSkeleton height={t.space[12] * 2} radius={t.radius.card} />
        <AppSkeleton height={t.space[12] * 4} radius={t.radius.sheet} />
      </View>
    </>
  );
};

export default DetailsLoading;
