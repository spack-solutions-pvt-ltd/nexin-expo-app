import { useCallback, useEffect, useState } from 'react';

import { usePrimeClientConfig } from '@/features/client-config';
import { useFleet } from '@/features/fleet';

import { useAuth } from './useAuth';
import type { BootStatus } from '../types/auth.types';
import { checkSession, classifySessionError, restoreSession } from '../utils/authFlow';

type Boot = { status: BootStatus; retrying: boolean; retry: () => void };

export const useBoot = (): Boot => {
  const primeConfig = usePrimeClientConfig();
  const { mode, user, userStatus, userError, loadUser } = useAuth();
  const { loadDriver } = useFleet();
  const [status, setStatus] = useState<BootStatus>('loading');
  const [retrying, setRetrying] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [reloadingUser, setReloadingUser] = useState(false);

  useEffect(() => {
    let alive = true;
    void (async () => {
      await restoreSession();
      await primeConfig();
      const outcome = await checkSession({ loadUser, loadDriver });
      if (!alive) return;
      setStatus(outcome);
      setRetrying(false);
    })();
    return () => {
      alive = false;
    };
  }, [primeConfig, loadUser, loadDriver, attempt]);

  const retry = useCallback(() => {
    if (retrying) return;
    setRetrying(true);
    setAttempt(n => n + 1);
  }, [retrying]);

  // Stays on the error screen, with a spinner, while a retry of the user load runs.
  const userLoadFailed =
    status === 'ready' &&
    mode === 'consumer' &&
    !user &&
    (reloadingUser || (userStatus === 'error' && classifySessionError(userError) !== 'expired'));

  if (userLoadFailed) {
    return {
      status: 'error',
      retrying: reloadingUser,
      retry: () => {
        if (reloadingUser) return;
        setReloadingUser(true);
        void loadUser()
          .catch(() => undefined)
          .finally(() => setReloadingUser(false));
      },
    };
  }

  return { status, retrying, retry };
};
