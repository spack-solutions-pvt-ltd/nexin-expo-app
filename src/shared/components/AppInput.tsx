import { useEffect, useState, type ComponentRef, type ReactNode, type Ref } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import type { LucideIcon } from 'lucide-react-native';
import Animated, {
  FadeIn,
  interpolateColor,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import AppText from './AppText';

import { icon, layout, radius, space, useTheme, withAlpha } from '@/shared/theme';

// The focus / error ring; the padding gives the same width back so text doesn't shift.
const RING = 1.5;
const LARGE_HEIGHT = 56;

export type AppInputProps = Omit<TextInputProps, 'style' | 'placeholderTextColor'> & {
  label?: string;
  hint?: string;
  error?: string;
  icon?: LucideIcon;
  prefix?: string;
  trailing?: ReactNode;
  size?: 'default' | 'large';
  ref?: Ref<ComponentRef<typeof TextInput>>;
};

const AppInput = ({
  label,
  hint,
  error,
  icon: Icon,
  prefix,
  trailing,
  size = 'default',
  editable = true,
  onFocus,
  onBlur,
  ref,
  ...rest
}: AppInputProps) => {
  const t = useTheme();
  const c = t.colors;
  const reduceMotion = useReducedMotion();
  const [focused, setFocused] = useState(false);
  const lift = useSharedValue(0);
  const shake = useSharedValue(0);
  const large = size === 'large';
  const strong = error ? c.danger : c.accent;
  const strongOff = withAlpha(strong, 0);
  const active = focused || !!error;
  // No lineHeight on a one-line TextInput: iOS then draws the text low and clips descenders.
  const textStyle = [
    { ...(large ? t.type.headline : t.type.body), lineHeight: undefined },
    large && t.tabularNums,
  ];

  useEffect(() => {
    lift.set(withTiming(active ? 1 : 0, { duration: t.motion.durationFast }));
  }, [active, lift, t.motion.durationFast]);

  useEffect(() => {
    if (!error || reduceMotion) return;
    shake.set(
      withSequence(
        withTiming(-6, { duration: 50 }),
        withTiming(6, { duration: 70 }),
        withTiming(-3, { duration: 60 }),
        withTiming(0, { duration: 50 }),
      ),
    );
  }, [error, reduceMotion, shake]);

  const field = useAnimatedStyle(() => ({
    borderColor: interpolateColor(lift.value, [0, 1], [strongOff, strong]),
    transform: [{ translateX: shake.value }],
  }));

  return (
    <View style={styles.wrap}>
      {label ? (
        <AppText variant="subhead" tone="secondary">
          {label}
        </AppText>
      ) : null}
      <Animated.View
        style={[
          styles.field,
          large ? styles.large : styles.regular,
          { backgroundColor: c.surfaceSunken, opacity: editable ? 1 : 0.6 },
          field,
        ]}
      >
        {Icon ? (
          <Icon
            color={focused ? c.accentText : c.textTertiary}
            size={icon.control}
            strokeWidth={icon.stroke}
          />
        ) : null}
        {prefix ? (
          <View style={styles.prefix}>
            <AppText variant={large ? 'headline' : 'body'} tone="secondary" tabular>
              {prefix}
            </AppText>
            <View style={[styles.divider, { backgroundColor: c.borderStrong }]} />
          </View>
        ) : null}
        <TextInput
          ref={ref}
          editable={editable}
          placeholderTextColor={c.textTertiary}
          selectionColor={c.accent}
          maxFontSizeMultiplier={t.layout.maxFontScale}
          accessibilityLabel={label}
          accessibilityHint={error ?? hint}
          onFocus={e => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={e => {
            setFocused(false);
            onBlur?.(e);
          }}
          style={[textStyle, styles.input, { color: c.textPrimary }]}
          {...rest}
        />
        {trailing}
      </Animated.View>
      {error ? (
        <Animated.View key={error} entering={FadeIn.duration(t.motion.durationFast)}>
          <AppText variant="caption" tone="danger" accessibilityLiveRegion="polite">
            {error}
          </AppText>
        </Animated.View>
      ) : hint ? (
        <AppText variant="caption" tone="tertiary">
          {hint}
        </AppText>
      ) : null}
    </View>
  );
};

export default AppInput;

const styles = StyleSheet.create({
  wrap: { gap: space[2] },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.control,
    borderWidth: RING,
    paddingHorizontal: space[4] - RING,
    gap: space[3],
  },
  regular: { height: layout.inputHeight },
  large: { height: LARGE_HEIGHT },
  input: { flex: 1, paddingVertical: 0 },
  prefix: { flexDirection: 'row', alignItems: 'center', gap: space[3] },
  divider: { width: 1, height: space[5] },
});
