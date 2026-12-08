import * as Sentry from '@sentry/react-native';

import { log, redact } from '@/core/log';

describe('redact', () => {
  it('hides secret-looking keys at any depth', () => {
    expect(
      redact({
        accessToken: 'abc',
        user: { id: 1, refresh_token: 'x' },
        headers: { Authorization: 'Bearer y' },
      }),
    ).toEqual({
      accessToken: '[redacted]',
      user: { id: 1, refresh_token: '[redacted]' },
      headers: { Authorization: '[redacted]' },
    });
  });
});

describe('log', () => {
  const dev = __DEV__;
  const setDev = (value: boolean) => Object.assign(globalThis, { __DEV__: value });
  afterEach(() => {
    setDev(dev);
    jest.restoreAllMocks();
    jest.mocked(Sentry.captureMessage).mockClear();
  });

  it('prints to the console in development, redacted', () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);

    log.warn('refresh failed', { token: 'abc', status: 500 });

    expect(warn).toHaveBeenCalledWith('refresh failed', { token: '[redacted]', status: 500 });
    expect(Sentry.captureMessage).not.toHaveBeenCalled();
  });

  it('sends warnings and errors to Sentry in release and drops info', () => {
    setDev(false);
    const info = jest.spyOn(console, 'info').mockImplementation(() => undefined);

    log.info('socket connected');
    log.warn('refresh failed', { token: 'abc' });
    log.error('boot failed');

    expect(info).not.toHaveBeenCalled();
    expect(Sentry.captureMessage).toHaveBeenCalledTimes(2);
    expect(Sentry.captureMessage).toHaveBeenCalledWith('refresh failed', {
      level: 'warning',
      extra: { data: { token: '[redacted]' } },
    });
    expect(Sentry.captureMessage).toHaveBeenCalledWith('boot failed', {
      level: 'error',
      extra: undefined,
    });
  });
});
