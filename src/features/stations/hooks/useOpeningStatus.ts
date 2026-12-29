import { useEffect, useState } from 'react';

import { useRefocus } from '@/core/request';

import type { OpeningHours } from '../types/stations.types';
import { openingInfo, openingStatus } from '../utils/openingHours';

// setTimeout can't wait longer than about 24.8 days.
const MAX_WAIT_MS = 2 ** 31 - 1;

// Re-reads the clock when the station opens or closes, at midnight, and when the screen is back.
export const useOpeningStatus = (hours: OpeningHours | null) => {
  const [now, setNow] = useState(() => Date.now());
  const status = hours ? openingStatus(hours, now) : null;
  const nextTick = status ? Math.min(status.changeAt ?? Infinity, status.nextDayAt) : null;

  useEffect(() => {
    if (nextTick === null) return;
    const wait = Math.min(Math.max(nextTick - Date.now(), 0) + 1000, MAX_WAIT_MS);
    const timer = setTimeout(() => setNow(Date.now()), wait);
    return () => clearTimeout(timer);
  }, [nextTick]);

  useRefocus(() => setNow(Date.now()));

  return status ? { status, info: openingInfo(status), now } : null;
};
