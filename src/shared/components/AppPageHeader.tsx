import { StyleSheet, View } from 'react-native';

import type { Href } from 'expo-router';
import Animated from 'react-native-reanimated';

import AppBackButton from './AppBackButton';
import AppText from './AppText';

import { space } from '@/shared/theme';

import { riseIn } from '@/shared/utils/motion';

export type AppPageHeaderProps = {
  title: string;
  subtitle?: string | null;
  eyebrow?: string | null;
  fallbackHref: Href;
  // Replaces plain back, e.g. stepping back through the wizard.
  onBack?: () => void;
  // A bigger title for form screens that open on their own.
  large?: boolean;
};

const AppPageHeader = ({
  title,
  subtitle,
  eyebrow,
  fallbackHref,
  onBack,
  large = false,
}: AppPageHeaderProps) => {
  return (
    <Animated.View entering={riseIn(0)} style={large ? styles.large : styles.header}>
      <View style={styles.row}>
        <AppBackButton fallbackHref={fallbackHref} onPress={onBack} hardwareBack={!!onBack} />
      </View>
      <View style={styles.titles}>
        {eyebrow ? (
          <AppText variant="caption" tone="accent" tabular>
            {eyebrow}
          </AppText>
        ) : null}
        <AppText variant={large ? 'title2' : 'title3'} accessibilityRole="header">
          {title}
        </AppText>
        {subtitle ? (
          <AppText variant="caption" tone="secondary">
            {subtitle}
          </AppText>
        ) : null}
      </View>
    </Animated.View>
  );
};

export default AppPageHeader;

const styles = StyleSheet.create({
  header: { gap: space[3] },
  large: { gap: space[4] },
  titles: { gap: space.half },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
