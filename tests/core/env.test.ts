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
  sentryDsn,
} from '@/core/config';

jest.mock('expo-constants', () => ({
  __esModule: true,
  default: {
    expoConfig: {
      extra: {
        // config.ts also parses the brand at import time
        brand: jest.requireActual('../fixtures/brand.config').default,
        appEnv: 'staging',
        // no maps, push or sentry: every build switch must default to off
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
      API_URL: 'https://api.example.com/v1',
      SOCKET_URL: 'https://ws.example.com',
      CLIENT_TOKEN: 'abc',
    });
  });

  it('throws on a malformed extra', () => {
    expect(() => buildEnv({ appEnv: 'qa', env: {} })).toThrow(/Invalid env/);
  });

  it('turns every build switch off when it is missing', () => {
    expect({ googleMapsOnIos, googleMapsOnAndroid, pushEnabled, sentryDsn }).toEqual({
      googleMapsOnIos: false,
      googleMapsOnAndroid: false,
      pushEnabled: false,
      sentryDsn: null,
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
      sentry: { dsn: 'https://key@sentry.example.com/1' },
    });
    expect(on.googleMapsOnAndroid).toBe(true);
    expect(on.pushEnabled).toBe(true);
    expect(on.sentryDsn).toBe('https://key@sentry.example.com/1');

    const malformed = withSwitches({ maps: { googleOnIos: 'yes' }, sentry: { dsn: 'nope' } });
    expect(malformed.googleMapsOnAndroid).toBe(false);
    expect(malformed.sentryDsn).toBeNull();
    expect(malformed.pushEnabled).toBe(true);
  });
});
