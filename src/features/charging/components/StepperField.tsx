import { useId, useState } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  View,
  type KeyboardTypeOptions,
  type LayoutChangeEvent,
} from 'react-native';

import { Minus, Plus, type LucideIcon } from 'lucide-react-native';

import { AppKeyboardDone, AppPressable, AppText } from '@/shared/components';

import { icon, layout, radius, space, TYPE_SCALE, useTheme } from '@/shared/theme';

type StepperFieldProps = {
  label: string;
  value: string;
  onChange: (text: string) => void;
  onStep: (direction: 1 | -1) => void;
  placeholder: string;
  prefix?: string;
  suffix?: string;
  hint?: string | null;
  error?: string | null;
  decreaseLabel: string;
  increaseLabel: string;
  // Rupees take whole numbers; kWh needs the decimal point.
  keyboardType?: Extract<KeyboardTypeOptions, 'number-pad' | 'decimal-pad'>;
  doneLabel: string;
};

const ROUND = 40;
// First-frame guess before the hidden copy is measured.
const DIGIT_WIDTH = 0.6;

type StepButtonProps = { icon: LucideIcon; label: string; onPress: () => void };

const StepButton = ({ icon: Icon, label, onPress }: StepButtonProps) => {
  const t = useTheme();
  return (
    <AppPressable
      onPress={onPress}
      haptic="selection"
      feedback="scale"
      accessibilityRole="button"
      accessibilityLabel={label}
      style={[
        styles.round,
        styles.ring,
        {
          borderColor: t.colors.borderStrong,
          backgroundColor: t.colors.surfaceRaised,
        },
      ]}
    >
      <Icon color={t.colors.textPrimary} size={icon.meta} strokeWidth={icon.stroke} />
    </AppPressable>
  );
};

const StepperField = ({
  label,
  value,
  onChange,
  onStep,
  placeholder,
  prefix,
  suffix,
  hint,
  error,
  decreaseLabel,
  increaseLabel,
  keyboardType = 'decimal-pad',
  doneLabel,
}: StepperFieldProps) => {
  const t = useTheme();
  const accessoryId = `stepper-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const typed = value.length > 0;
  const shown = value || placeholder;
  const [measured, setMeasured] = useState<{ text: string; width: number } | null>(null);
  // The input spans the whole middle so digits never clip; the unit sits beside the
  // centred text, placed from a hidden copy measured in the same font.
  const half =
    (measured?.text === shown
      ? measured.width
      : shown.length * TYPE_SCALE.title1.size * DIGIT_WIDTH) /
      2 +
    space[1];
  const onMeasure = (e: LayoutChangeEvent) =>
    setMeasured({ text: shown, width: e.nativeEvent.layout.width });
  const textStyle = [t.type.title1, t.tabularNums, { lineHeight: undefined }];

  return (
    <View style={styles.gap}>
      <View style={[styles.row, styles.gap]}>
        <StepButton icon={Minus} label={decreaseLabel} onPress={() => onStep(-1)} />
        <View style={[styles.row, styles.middle, styles.field]}>
          <Text
            onLayout={onMeasure}
            maxFontSizeMultiplier={layout.maxFontScale}
            numberOfLines={1}
            accessible={false}
            importantForAccessibility="no-hide-descendants"
            pointerEvents="none"
            style={[textStyle, styles.measure]}
          >
            {shown}
          </Text>
          <TextInput
            value={value}
            onChangeText={onChange}
            placeholder={placeholder}
            placeholderTextColor={t.colors.textTertiary}
            keyboardType={keyboardType}
            returnKeyType="done"
            submitBehavior="blurAndSubmit"
            inputAccessoryViewID={accessoryId}
            selectionColor={t.colors.accent}
            accessibilityLabel={label}
            maxFontSizeMultiplier={layout.maxFontScale}
            style={[textStyle, styles.input, { color: t.colors.textPrimary }]}
          />
          {prefix ? (
            <View pointerEvents="none" style={[styles.unit, styles.before, { marginRight: half }]}>
              <AppText variant="title3" tone={typed ? 'secondary' : 'tertiary'}>
                {prefix}
              </AppText>
            </View>
          ) : null}
          {suffix ? (
            <View pointerEvents="none" style={[styles.unit, styles.after, { marginLeft: half }]}>
              <AppText variant="subhead" tone="secondary">
                {suffix}
              </AppText>
            </View>
          ) : null}
        </View>
        <StepButton icon={Plus} label={increaseLabel} onPress={() => onStep(1)} />
      </View>
      <AppKeyboardDone id={accessoryId} label={doneLabel} />
      {error || hint ? (
        <AppText
          variant="caption"
          tone={error ? undefined : 'secondary'}
          align="center"
          tabular
          accessibilityLiveRegion={error ? 'polite' : undefined}
          style={error ? { color: t.colors.dangerText } : undefined}
        >
          {error ?? hint}
        </AppText>
      ) : null}
    </View>
  );
};

export default StepperField;

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  middle: {
    flex: 1,
    justifyContent: 'center',
  },
  input: {
    flex: 1,
    alignSelf: 'stretch',
    padding: 0,
    textAlign: 'center',
  },
  unit: { position: 'absolute', top: 0, bottom: 0, justifyContent: 'center' },
  before: { right: '50%' },
  after: { left: '50%' },
  measure: { position: 'absolute', opacity: 0 },
  round: {
    width: ROUND,
    height: ROUND,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ring: { borderRadius: radius.pill, borderWidth: layout.hairline },
  gap: { gap: space[2] },
  // Keeps the row the same height while the value grows.
  field: { minHeight: ROUND },
});
