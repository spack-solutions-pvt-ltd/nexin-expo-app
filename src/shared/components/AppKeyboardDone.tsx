import { InputAccessoryView, Keyboard, Platform, StyleSheet, View } from 'react-native';

import AppPressable from './AppPressable';
import AppText from './AppText';

import { layout, space, useTheme } from '@/shared/theme';

export type AppKeyboardDoneProps = {
  // Matches the input's inputAccessoryViewID.
  id: string;
  label: string;
};

// iOS number pads have no return key; this bar above them closes the keyboard. Android has one.
const AppKeyboardDone = ({ id, label }: AppKeyboardDoneProps) => {
  const t = useTheme();
  if (Platform.OS !== 'ios') return null;

  return (
    <InputAccessoryView nativeID={id}>
      <View
        style={[
          styles.bar,
          { backgroundColor: t.colors.surfaceRaised, borderTopColor: t.colors.border },
        ]}
      >
        <AppPressable
          onPress={() => Keyboard.dismiss()}
          feedback="opacity"
          accessibilityRole="button"
          accessibilityLabel={label}
          style={styles.button}
        >
          <AppText
            variant="callout"
            style={{ color: t.colors.accentText, fontFamily: t.type.headline.fontFamily }}
          >
            {label}
          </AppText>
        </AppPressable>
      </View>
    </InputAccessoryView>
  );
};

export default AppKeyboardDone;

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingHorizontal: space[2],
    borderTopWidth: layout.hairline,
  },
  button: {
    minHeight: layout.minTouch,
    justifyContent: 'center',
    paddingHorizontal: space[3],
  },
});
