import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import Animated from 'react-native-reanimated';

import { AppText } from '@/shared/components';

import { layout, radius, space, useTheme } from '@/shared/theme';

import { riseIn } from '@/shared/utils/motion';

type FormSectionProps = {
  title: string;
  step: number;
  children: ReactNode;
};

// A small uppercase label over one card of fields.
const FormSection = ({ title, step, children }: FormSectionProps) => {
  const t = useTheme();

  return (
    <Animated.View entering={riseIn(step)} style={styles.section}>
      <AppText
        variant="caption"
        tone="secondary"
        accessibilityRole="header"
        style={styles.overline}
      >
        {title}
      </AppText>
      <View
        style={[
          styles.card,
          { borderColor: t.colors.border, backgroundColor: t.colors.surfaceRaised },
        ]}
      >
        {children}
      </View>
    </Animated.View>
  );
};

export default FormSection;

const styles = StyleSheet.create({
  section: { gap: space[2] },
  overline: { textTransform: 'uppercase', letterSpacing: 1, paddingHorizontal: space[1] },
  card: {
    gap: space[3],
    padding: space[3],
    borderRadius: radius.card,
    borderWidth: layout.hairline,
  },
});
