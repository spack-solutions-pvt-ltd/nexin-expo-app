/* eslint-disable no-console -- this is the one place allowed to use console */
import * as Sentry from '@sentry/react-native';

type Level = 'debug' | 'info' | 'warn' | 'error';

const SECRET_KEYS = /token|authorization|password|otp|secret/i;

export function redact(value: unknown, depth = 0): unknown {
  if (depth > 4 || value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map(v => redact(v, depth + 1));
  return Object.fromEntries(
    Object.entries(value).map(([k, v]) => [
      k,
      SECRET_KEYS.test(k) ? '[redacted]' : redact(v, depth + 1),
    ]),
  );
}

// Development prints everything to the console. Release sends warnings and errors to Sentry
// (a no-op when initSentry never ran) and drops debug and info.
function write(level: Level, message: string, data?: unknown) {
  const safe = data === undefined ? undefined : redact(data);

  if (__DEV__) {
    if (safe === undefined) console[level](message);
    else console[level](message, safe);
    return;
  }

  if (level === 'debug' || level === 'info') return;
  Sentry.captureMessage(message, {
    level: level === 'warn' ? 'warning' : 'error',
    extra: safe === undefined ? undefined : { data: safe },
  });
}

export const log = {
  debug: (message: string, data?: unknown) => write('debug', message, data),
  info: (message: string, data?: unknown) => write('info', message, data),
  warn: (message: string, data?: unknown) => write('warn', message, data),
  error: (message: string, data?: unknown) => write('error', message, data),
};
