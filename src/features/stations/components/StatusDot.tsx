import { StyleSheet, View } from 'react-native';

import { radius, space } from '@/shared/theme';

type StatusDotProps = {
  color: string;
};

const StatusDot = ({ color }: StatusDotProps) => (
  <View style={[styles.dot, { backgroundColor: color }]} />
);

export default StatusDot;

const styles = StyleSheet.create({
  dot: { width: space[2], height: space[2], borderRadius: radius.pill },
});
