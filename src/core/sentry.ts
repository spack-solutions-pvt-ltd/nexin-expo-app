import * as Sentry from '@sentry/react-native';

import { APP_ENV, sentryDsn } from '@/core/config';

// Release builds only: in development the logger prints to the console instead.
export const sentryEnabled = !__DEV__ && sentryDsn !== null;

export function initSentry() {
  if (!sentryEnabled || !sentryDsn) return;

  Sentry.init({
    dsn: sentryDsn,
    environment: APP_ENV,
    sendDefaultPii: false,
    tracesSampleRate: 0,
  });
}

export const wrapRoot = Sentry.wrap;
