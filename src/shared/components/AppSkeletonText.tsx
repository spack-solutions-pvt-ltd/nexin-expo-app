import { StyleSheet, View } from 'react-native';

import AppSkeleton from './AppSkeleton';

import { space } from '@/shared/theme';

type AppSkeletonTextProps = {
  lines?: number;
  lineHeight?: number;
};

const AppSkeletonText = ({ lines = 3, lineHeight = 14 }: AppSkeletonTextProps) => {
  return (
    <View style={styles.lines} accessibilityLabel="Loading" accessibilityRole="progressbar">
      {Array.from({ length: lines }, (_, i) => (
        <AppSkeleton key={i} height={lineHeight} width={i === lines - 1 ? '60%' : '100%'} />
      ))}
    </View>
  );
};

export default AppSkeletonText;

const styles = StyleSheet.create({
  lines: { gap: space[2] },
});
