import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import AppPressable from './AppPressable';

import { layout, radius, useTheme } from '@/shared/theme';

export type AppCardProps = {
  children: ReactNode;
  onPress?: () => void;
  elevation?: 'flat' | 'elevated';
  padded?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
};

const AppCard = ({
  children,
  onPress,
  elevation = 'flat',
  padded = true,
  style,
  accessibilityLabel,
}: AppCardProps) => {
  const t = useTheme();
  // Flat everywhere: an elevated card is the raised surface with a stronger hairline, no shadow.
  const elevated = elevation === 'elevated';
  const base = [
    styles.card,
    padded ? styles.padded : styles.unpadded,
    {
      backgroundColor: elevated ? t.colors.surfaceRaised : t.colors.surface,
      borderColor: elevated ? t.colors.borderStrong : t.colors.border,
    },
  ];
  if (onPress) {
    return (
      <AppPressable onPress={onPress} style={[base, style]} accessibilityLabel={accessibilityLabel}>
        {children}
      </AppPressable>
    );
  }
  return <View style={[base, style]}>{children}</View>;
};

export default AppCard;

const styles = StyleSheet.create({
  card: { borderRadius: radius.card, borderWidth: layout.hairline },
  padded: { padding: layout.cardPadding },
  unpadded: { padding: 0 },
});
