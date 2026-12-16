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
  });

  it('prints to the console in development, redacted', () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);

    log.warn('refresh failed', { token: 'abc', status: 500 });

    expect(warn).toHaveBeenCalledWith('refresh failed', { token: '[redacted]', status: 500 });
  });

  it('prints nothing in release', () => {
    setDev(false);
    const info = jest.spyOn(console, 'info').mockImplementation(() => undefined);
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    const error = jest.spyOn(console, 'error').mockImplementation(() => undefined);

    log.info('socket connected');
    log.warn('refresh failed', { token: 'abc' });
    log.error('boot failed');

    expect(info).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
    expect(error).not.toHaveBeenCalled();
  });
});
