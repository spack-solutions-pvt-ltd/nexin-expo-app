import type { ComponentRef, Ref } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { Search, X } from 'lucide-react-native';

import AppPressable from './AppPressable';

import { layout, radius, space, useTheme } from '@/shared/theme';

const HEIGHT = layout.minTouch;
const CLEAR = space[8] - space[1];
// Centres the clear button vertically and keeps the same gap on its right.
const INSET = (HEIGHT - CLEAR) / 2;

export type AppSearchBarProps = {
  value: string;
  onChangeText: (text: string) => void;
  placeholder: string;
  // Shown with the clear button; defaults to clearing the text.
  onClear?: () => void;
  clearLabel?: string;
  autoFocus?: boolean;
  ref?: Ref<ComponentRef<typeof TextInput>>;
};

// The app's search field: a solid white pill with a hairline edge, a search icon, and a clear
// button once there is text. Used by the Stations tab and the vehicle pickers.
const AppSearchBar = ({
  value,
  onChangeText,
  placeholder,
  onClear,
  clearLabel = 'Clear search',
  autoFocus,
  ref,
}: AppSearchBarProps) => {
  const t = useTheme();

  return (
    <View
      style={[
        styles.capsule,
        { borderColor: t.colors.border, backgroundColor: t.colors.surfaceRaised },
      ]}
    >
      <Search color={t.colors.textSecondary} size={t.icon.meta} strokeWidth={t.icon.stroke} />
      <TextInput
        ref={ref}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={t.colors.textTertiary}
        selectionColor={t.colors.accent}
        accessibilityLabel={placeholder}
        returnKeyType="search"
        autoCorrect={false}
        autoCapitalize="none"
        autoFocus={autoFocus}
        maxFontSizeMultiplier={t.layout.maxFontScale}
        style={[
          styles.input,
          t.type.subhead,
          { lineHeight: undefined, color: t.colors.textPrimary },
        ]}
      />
      {value ? (
        <AppPressable
          onPress={onClear ?? (() => onChangeText(''))}
          haptic="light"
          accessibilityRole="button"
          accessibilityLabel={clearLabel}
          hitSlop={t.space[2]}
          style={[styles.clear, { backgroundColor: t.colors.surfaceSunken }]}
        >
          <X color={t.colors.textPrimary} size={t.icon.meta} strokeWidth={t.icon.stroke} />
        </AppPressable>
      ) : null}
    </View>
  );
};

export default AppSearchBar;

const styles = StyleSheet.create({
  capsule: {
    flexDirection: 'row',
    alignItems: 'center',
    height: HEIGHT,
    gap: space[2],
    paddingLeft: space[4],
    paddingRight: INSET,
    borderRadius: radius.pill,
    borderWidth: layout.hairline,
  },
  input: {
    flex: 1,
    height: '100%',
  },
  clear: {
    width: CLEAR,
    height: CLEAR,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
