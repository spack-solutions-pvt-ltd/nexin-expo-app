import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import * as SplashScreen from 'expo-splash-screen';
import { Appearance, StyleSheet } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { brand } from '@/core/config';
import { useSplash } from '@/core/splash';
import { KV_KEYS, kv } from '@/core/storage';
import { images } from '@/shared/assets/images';
import { AppSplashOverlay } from '@/shared/components';
import { ThemeProvider } from '@/shared/theme';

jest.mock('@/core/log');
jest.mock('expo-splash-screen', () => ({ hideAsync: jest.fn(async () => undefined) }));
jest.mock('@/shared/assets/images', () => ({
  images: { logo: 1, logoDark: 2, splash: 3, splashDark: 4 },
}));

const hideAsync = jest.mocked(SplashScreen.hideAsync);
const setColorScheme = jest.spyOn(Appearance, 'setColorScheme');

const METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

const LOOK = {
  light: { background: brand.splash.backgroundColor, image: images.splash },
  dark: { background: brand.splash.darkBackgroundColor, image: images.splashDark },
};

const show = (phone: 'light' | 'dark', app: 'light' | 'dark') => {
  useSplash.setState({ phoneScheme: phone, nativeHidden: false, themed: false });
  kv.setString(KV_KEYS.appearance, app);
  return render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <ThemeProvider>
        <AppSplashOverlay ready={false} />
      </ThemeProvider>
    </SafeAreaProvider>,
  );
};

const styleOf = (id: string) => StyleSheet.flatten(screen.getByTestId(id).props.style);
const layout = () =>
  act(async () => {
    await fireEvent(screen.getByTestId('splash-overlay'), 'layout', {
      nativeEvent: { layout: { x: 0, y: 0, width: 390, height: 844 } },
    });
  });

beforeEach(() => {
  hideAsync.mockReset().mockResolvedValue(undefined);
  setColorScheme.mockClear();
});
afterEach(() => kv.remove(KV_KEYS.appearance));

describe.each([
  ['light', 'light'],
  ['light', 'dark'],
  ['dark', 'light'],
  ['dark', 'dark'],
] as const)('phone %s, app %s', (phone, app) => {
  it("starts as the native splash, then takes the app's theme at the same size", async () => {
    await show(phone, app);

    expect(styleOf('splash-phone-background').backgroundColor).toBe(LOOK[phone].background);
    expect(screen.getByTestId('splash-phone-logo').props.source).toBe(LOOK[phone].image);
    expect(useSplash.getState().themed).toBe(false);

    if (phone === app) {
      expect(screen.queryByTestId('splash-app-logo')).toBeNull();
    } else {
      expect(styleOf('splash-app-background').backgroundColor).toBe(LOOK[app].background);
      expect(screen.getByTestId('splash-app-logo').props.source).toBe(LOOK[app].image);
      const { width, height } = styleOf('splash-phone-logo');
      expect(styleOf('splash-app-logo')).toMatchObject({ width, height });
      expect(width).toBe(brand.splash.imageWidth);
    }

    await layout();
    await waitFor(() => expect(useSplash.getState().themed).toBe(true));
  });
});

it('leaves the phone theme alone until the native splash has hidden', async () => {
  let hidden: () => void = () => undefined;
  hideAsync.mockReturnValue(new Promise(resolve => (hidden = () => resolve(undefined))));
  await show('dark', 'light');
  await layout();

  expect(hideAsync).toHaveBeenCalled();
  expect(setColorScheme).not.toHaveBeenCalled();
  expect(useSplash.getState().themed).toBe(false);

  await act(async () => hidden());
  expect(setColorScheme).toHaveBeenCalledWith('light');
});
