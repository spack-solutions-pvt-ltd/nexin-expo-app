import { Platform, StyleSheet, View } from 'react-native';

import { Redirect, Stack } from 'expo-router';

import { useTheme } from '@/shared/theme';

import { screenStatusBar } from '@/shared/utils/statusBar';

import { useRouteGuard } from '../hooks/useRouteGuard';
import type { RouteGroup } from '../types/auth.types';

type GuardedStackProps = { group: RouteGroup };

const GuardedStack = ({ group }: GuardedStackProps) => {
  const t = useTheme();
  const decision = useRouteGuard(group);

  if (decision === 'redirect') return <Redirect href="/" />;
  if (decision === 'end-session')
    return <View style={[styles.fill, { backgroundColor: t.colors.bg }]} />;

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        // Android's default (fade and scale) stutters on mid-range phones.
        animation: group === 'auth' || Platform.OS === 'android' ? 'ios_from_right' : 'default',
        freezeOnBlur: true,
        ...screenStatusBar(t.scheme === 'dark' ? 'light' : 'dark'),
        contentStyle: group === 'auth' ? { backgroundColor: t.colors.bg } : undefined,
      }}
    />
  );
};

export default GuardedStack;

const styles = StyleSheet.create({
  fill: { flex: 1 },
});
