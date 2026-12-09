import { StyleSheet, View } from 'react-native';

import { GuardedStack } from '@/features/auth';
import { ResumeChargingOverlay } from '@/features/charging';

export default function AppLayout() {
  return (
    <View style={styles.root}>
      <GuardedStack group="app" />
      <ResumeChargingOverlay />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
