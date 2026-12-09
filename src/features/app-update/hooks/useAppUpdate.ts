import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { usePathname } from 'expo-router';

import { log } from '@/core/log';
import { useAction, useRequest } from '@/core/request';
import { toast } from '@/shared/utils/toast';

import { appUpdateApi } from '../api/appUpdate.api';
import { BUSY_ROUTES, UPDATE_COPY } from '../constants/appUpdate.constants';

const RECHECK_MS = 60 * 60 * 1000;

export const useAppUpdate = () => {
  const pathname = usePathname();
  const request = useRequest(appUpdateApi.check);
  const [dismissed, setDismissed] = useState(false);
  const lastCheck = useRef(0);
  const start = useAction(appUpdateApi.start);
  const { refetch, error } = request;
  const update = request.data?.available ? request.data : null;

  useEffect(() => {
    lastCheck.current = Date.now();
    const sub = AppState.addEventListener('change', state => {
      if (state !== 'active' || Date.now() - lastCheck.current < RECHECK_MS) return;
      lastCheck.current = Date.now();
      void refetch();
    });
    return () => sub.remove();
  }, [refetch]);

  // Builds not installed from Google Play can't ask it; that's expected.
  useEffect(() => {
    if (error) log.info('update check skipped', { error: String(error) });
  }, [error]);

  const busy = BUSY_ROUTES.some(route => route.test(pathname));
  const forced = update?.forced ?? false;

  return {
    open: !!update && !busy && (forced || !dismissed),
    version: update?.version ?? null,
    forced,
    starting: start.isPending,
    later: () => {
      if (!forced) setDismissed(true);
    },
    updateNow: async () => {
      if (start.isPending) return;

      try {
        await start.run(forced);
      } catch {
        toast.error(UPDATE_COPY.storeError);
      }
    },
  };
};
