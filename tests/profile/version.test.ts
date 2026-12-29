import { Platform } from 'react-native';

import { PROFILE_COPY } from '@/features/profile/constants/profile.constants';
import { readAppVersion } from '@/features/profile/utils/version';

const mockApp: { nativeApplicationVersion: string | null; nativeBuildVersion: string } = {
  nativeApplicationVersion: null,
  nativeBuildVersion: '7',
};

jest.mock('@/core/log');
jest.mock('expo-application', () => ({
  get nativeApplicationVersion() {
    return mockApp.nativeApplicationVersion;
  },
  get nativeBuildVersion() {
    return mockApp.nativeBuildVersion;
  },
}));
jest.mock('expo-constants', () => ({
  __esModule: true,
  default: { expoConfig: { version: '0.0.8', ios: { version: '1.1.4' } } },
}));

describe('Profile version text', () => {
  const os = Platform.OS;

  beforeEach(() => {
    mockApp.nativeApplicationVersion = null;
  });
  afterEach(() => {
    Platform.OS = os;
  });

  it('shows the installed version without the build number', () => {
    mockApp.nativeApplicationVersion = '2.3.4';
    expect(PROFILE_COPY.version('Any Brand', readAppVersion())).toBe('Any Brand v2.3.4');
  });

  it.each([
    ['ios', '1.1.4'],
    ['android', '0.0.8'],
  ] as const)(
    'with no installed version, %s falls back to its own config version',
    (name, want) => {
      Platform.OS = name;
      expect(readAppVersion()).toBe(want);
    },
  );
});
