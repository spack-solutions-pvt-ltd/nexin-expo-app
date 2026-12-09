import { StyleSheet, View } from 'react-native';

import { WifiOff } from 'lucide-react-native';

import { AppButton, AppReveal, AppText } from '@/shared/components';

import AuthScaffold from '../components/AuthScaffold';

import { icon, radius, space, useTheme } from '@/shared/theme';

export type BootErrorScreenProps = { onRetry: () => void; retrying?: boolean };

const GLYPH = 22;

const BootErrorScreen = ({ onRetry, retrying }: BootErrorScreenProps) => {
  const t = useTheme();

  return (
    <AuthScaffold
      hero={
        <>
          <AppReveal index={0}>
            <View style={[styles.badge, { backgroundColor: t.colors.dangerSoft }]}>
              <WifiOff color={t.colors.dangerText} size={GLYPH} strokeWidth={icon.stroke} />
            </View>
          </AppReveal>
          <AppReveal index={1} style={styles.message}>
            <AppText variant="hero" accessibilityRole="header">
              Can&apos;t connect right now
            </AppText>
            <AppText variant="callout" tone="secondary">
              Check your internet connection and try again.
            </AppText>
          </AppReveal>
        </>
      }
      footer={<AppButton label="Try Again" onPress={onRetry} loading={retrying} />}
    />
  );
};

export default BootErrorScreen;

const styles = StyleSheet.create({
  badge: {
    width: space[12],
    height: space[12],
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.control,
  },
  message: { gap: space[2], marginTop: space[4] },
});
