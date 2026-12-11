import { ActivityIndicator, StyleSheet } from 'react-native';

import type { LucideIcon } from 'lucide-react-native';

import AppPressable from './AppPressable';

import { radius, useTheme } from '@/shared/theme';

export type AppIconButtonProps = {
  icon: LucideIcon;
  label: string;
  onPress: () => void;
  loading?: boolean;
};

// Same size and fill as the filled back button, so the two sit as a pair in a header.
const SIZE = 40;

const AppIconButton = ({ icon: Icon, label, onPress, loading = false }: AppIconButtonProps) => {
  const t = useTheme();

  return (
    <AppPressable
      onPress={loading ? undefined : onPress}
      haptic="selection"
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ busy: loading }}
      style={[styles.button, { backgroundColor: t.colors.surfaceSunken }]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={t.colors.textPrimary} />
      ) : (
        <Icon color={t.colors.textPrimary} size={t.icon.control} strokeWidth={t.icon.stroke} />
      )}
    </AppPressable>
  );
};

export default AppIconButton;

const styles = StyleSheet.create({
  button: {
    width: SIZE,
    height: SIZE,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
