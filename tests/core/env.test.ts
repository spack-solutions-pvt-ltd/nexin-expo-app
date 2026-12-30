// jest.mock is hoisted above imports by babel-jest.
import {
  API_URL,
  APP_ENV,
  buildEnv,
  CLIENT_TOKEN,
  googleMapsOnAndroid,
  googleMapsOnIos,
  pushEnabled,
  SOCKET_URL,
} from '@/core/config';

jest.mock('expo-constants', () => ({
  __esModule: true,
  default: {
    expoConfig: {
      extra: {
        // config.ts also parses the brand at import time
        brand: jest.requireActual('../fixtures/brand.config').default,
        appEnv: 'staging',
        // no maps or push: every build switch must default to off
        env: {
          apiHost: 'https://api.example.com/',
          socketUrl: 'https://ws.example.com',
          clientToken: 'abc',
        },
      },
    },
  },
}));

describe('core env', () => {
  it('reads expoConfig.extra and appends the API version', () => {
    expect({ APP_ENV, API_URL, SOCKET_URL, CLIENT_TOKEN }).toEqual({
      APP_ENV: 'staging',
      API_URL: 'https://api.example.com/v1/app',
      SOCKET_URL: 'https://ws.example.com',
      CLIENT_TOKEN: 'abc',
    });
  });

  it('throws on a malformed extra', () => {
    expect(() => buildEnv({ appEnv: 'qa', env: {} })).toThrow(/Invalid env/);
  });

  it('turns every build switch off when it is missing', () => {
    expect({ googleMapsOnIos, googleMapsOnAndroid, pushEnabled }).toEqual({
      googleMapsOnIos: false,
      googleMapsOnAndroid: false,
      pushEnabled: false,
    });
  });

  it('reads the build switches, and turns off only a malformed one', () => {
    const extra = jest.requireMock('expo-constants').default.expoConfig.extra;
    const withSwitches = (switches: object) => {
      let config: typeof import('@/core/config') | undefined;
      jest.isolateModules(() => {
        Object.assign(extra, switches);
        config = require('@/core/config');
      });
      return config!;
    };

    const on = withSwitches({
      maps: { googleOnIos: true, googleOnAndroid: true },
      push: { enabled: true, ios: true },
    });
    expect(on.googleMapsOnAndroid).toBe(true);
    expect(on.pushEnabled).toBe(true);

    const malformed = withSwitches({ maps: { googleOnIos: 'yes' } });
    expect(malformed.googleMapsOnAndroid).toBe(false);
    expect(malformed.pushEnabled).toBe(true);
  });
});
