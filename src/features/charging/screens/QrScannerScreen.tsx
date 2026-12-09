import { StyleSheet, View } from 'react-native';

import { CameraView } from 'expo-camera';
import { Flashlight, FlashlightOff, X } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppGlass, AppPressable, AppText } from '@/shared/components';

import CameraPermission from '../components/CameraPermission';
import InvalidQrCard from '../components/InvalidQrCard';
import ScanFrame from '../components/ScanFrame';

import { icon, layout, radius, space, useTheme } from '@/shared/theme';

import { SCANNER_COPY } from '../constants/charging.constants';
import { useCameraAccess } from '../hooks/useCameraAccess';
import { useQrScanner } from '../hooks/useQrScanner';

const QrScannerScreen = () => {
  const t = useTheme();
  const access = useCameraAccess();
  const scanner = useQrScanner();

  if (access.status !== 'granted') {
    return (
      <CameraPermission
        status={access.status}
        pending={access.pending}
        onAllow={access.allow}
        onNotNow={scanner.close}
      />
    );
  }

  const TorchIcon = scanner.torch ? FlashlightOff : Flashlight;

  return (
    <View style={[styles.fill, { backgroundColor: t.colors.neutral[950] }]}>
      <CameraView
        testID="qr-camera"
        style={StyleSheet.absoluteFill}
        facing="back"
        active={scanner.active}
        enableTorch={scanner.torch}
        barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
        onBarcodeScanned={scanner.scanning ? scanner.onScan : undefined}
      />

      <ScanFrame
        below={
          scanner.phase === 'scanning' ? (
            <AppText variant="callout" align="center" style={{ color: t.colors.neutral[50] }}>
              {SCANNER_COPY.hint}
            </AppText>
          ) : null
        }
      />

      <SafeAreaView edges={['top']} style={styles.top} pointerEvents="box-none">
        <View style={styles.bar}>
          <AppPressable
            onPress={scanner.close}
            feedback="scale"
            accessibilityRole="button"
            accessibilityLabel={SCANNER_COPY.close}
          >
            <AppGlass radius={radius.pill} style={[styles.center, styles.button]}>
              <X color={t.colors.textPrimary} size={icon.nav} strokeWidth={icon.stroke} />
            </AppGlass>
          </AppPressable>
          <AppText
            variant="headline"
            align="center"
            accessibilityRole="header"
            style={[styles.title, { color: t.colors.neutral[50] }]}
          >
            {SCANNER_COPY.title}
          </AppText>
          <AppPressable
            onPress={scanner.toggleTorch}
            feedback="scale"
            accessibilityRole="switch"
            accessibilityState={{ checked: scanner.torch }}
            accessibilityLabel={scanner.torch ? SCANNER_COPY.torchOff : SCANNER_COPY.torchOn}
          >
            {scanner.torch ? (
              <View
                style={[
                  styles.center,
                  styles.button,
                  styles.torchOn,
                  { backgroundColor: t.colors.accent },
                ]}
              >
                <TorchIcon color={t.colors.onAccent} size={icon.nav} strokeWidth={icon.stroke} />
              </View>
            ) : (
              <AppGlass radius={radius.pill} style={[styles.center, styles.button]}>
                <TorchIcon color={t.colors.textPrimary} size={icon.nav} strokeWidth={icon.stroke} />
              </AppGlass>
            )}
          </AppPressable>
        </View>
      </SafeAreaView>

      {scanner.phase === 'invalid' ? (
        <SafeAreaView edges={['bottom']} style={styles.bottom}>
          <InvalidQrCard onScanAgain={scanner.scanAgain} />
        </SafeAreaView>
      ) : null}
    </View>
  );
};

export default QrScannerScreen;

const styles = StyleSheet.create({
  fill: { flex: 1 },
  top: { position: 'absolute', top: 0, left: 0, right: 0 },
  bottom: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: space[4],
    paddingBottom: space[4],
  },
  bar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space[4], gap: space[3] },
  button: { width: layout.minTouch, height: layout.minTouch },
  torchOn: { borderRadius: radius.pill },
  title: { flex: 1 },
  center: { alignItems: 'center', justifyContent: 'center' },
});
