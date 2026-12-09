import { StyleSheet, View } from 'react-native';

import { ChevronDown } from 'lucide-react-native';

import { AppPressable, AppText } from '@/shared/components';

import { icon, layout, radius, space, useTheme } from '@/shared/theme';

type SelectFieldProps = {
  label: string;
  value: string | null;
  placeholder: string;
  onPress: () => void;
  disabled?: boolean;
  error?: string;
};

const RING = 1.5;

// A dropdown that looks like the kit's inputs; the options open in a sheet.
const SelectField = ({ label, value, placeholder, onPress, disabled, error }: SelectFieldProps) => {
  const t = useTheme();

  return (
    <View style={styles.wrap}>
      <AppText variant="subhead" tone="secondary">
        {label}
      </AppText>
      <AppPressable
        onPress={onPress}
        disabled={disabled}
        feedback="opacity"
        haptic="selection"
        accessibilityRole="button"
        accessibilityLabel={`${label}, ${value ?? placeholder}`}
        accessibilityHint={error}
        accessibilityState={{ disabled: !!disabled }}
        style={[
          styles.field,
          styles.box,
          {
            borderColor: error ? t.colors.danger : 'transparent',
            backgroundColor: t.colors.surfaceSunken,
            opacity: disabled ? 0.6 : 1,
          },
        ]}
      >
        <AppText
          variant="body"
          tone={value ? 'primary' : 'tertiary'}
          numberOfLines={1}
          style={styles.grow}
        >
          {value ?? placeholder}
        </AppText>
        <ChevronDown color={t.colors.textTertiary} size={icon.control} strokeWidth={icon.stroke} />
      </AppPressable>
      {error ? (
        <AppText variant="caption" tone="danger" accessibilityLiveRegion="polite">
          {error}
        </AppText>
      ) : null}
    </View>
  );
};

export default SelectField;

const styles = StyleSheet.create({
  field: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  grow: {
    flex: 1,
  },
  wrap: { gap: space[2] },
  box: {
    height: layout.inputHeight,
    gap: space[3],
    // Less padding by the ring width, so the text lines up with AppInput.
    paddingHorizontal: space[4] - RING,
    borderRadius: radius.control,
    borderWidth: RING,
  },
});
