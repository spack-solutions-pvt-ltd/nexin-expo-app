import { useCallback, useEffect, useState } from 'react';
import { AppState, Platform } from 'react-native';

import * as Location from 'expo-location';

import { log } from '@/core/log';
import { checkPermission, requestPermission, showPermissionBlocked } from '@/core/permissions';
import { useRefocus } from '@/core/request';
import { toast } from '@/shared/utils/toast';

import { MAP_COPY } from '../constants/stations.constants';
import type { Coordinates } from '../types/stations.types';

export type LocationPermission = 'checking' | 'granted' | 'off';

const currentPosition = async () => {
  try {
    return await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
  } catch (error) {
    if (Platform.OS !== 'ios') throw error;
    // iOS gives up after ~10 s without a 100 m fix indoors; a coarse fix still comes.
    return Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Lowest });
  }
};

const readPosition = async (): Promise<Coordinates> => {
  const last = await Location.getLastKnownPositionAsync();
  const position = last ?? (await currentPosition());

  return { latitude: position.coords.latitude, longitude: position.coords.longitude };
};

// Never asks on its own; it asks only when the user taps my-location.
export const useUserLocation = () => {
  const [location, setLocation] = useState<Coordinates | null>(null);
  const [locating, setLocating] = useState(false);
  const [permission, setPermission] = useState<LocationPermission>('checking');
  // Allowed but no fix, e.g. GPS off.
  const [readFailed, setReadFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let alive = true;

    const readIfAllowed = async () => {
      try {
        const granted = (await checkPermission('location')) === 'granted';
        if (alive) setPermission(granted ? 'granted' : 'off');
        if (!granted) return;
        const position = await readPosition();
        if (alive) setLocation(position);
      } catch (error) {
        log.warn('silent location read failed', { error: String(error) });
        if (alive) setReadFailed(true);
      }
    };

    void readIfAllowed();
    return () => {
      alive = false;
    };
  }, [attempt]);

  // Location may have been allowed on another screen meanwhile.
  useRefocus(() => {
    if (!location) setAttempt(n => n + 1);
  });

  // The user may allow location in Settings and come back. Not for GPS off: on Android its dialog
  // would reopen each time.
  useEffect(() => {
    if (permission !== 'off' || locating) return;
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') setAttempt(n => n + 1);
    });
    return () => sub.remove();
  }, [permission, locating]);

  const locate = useCallback(async (): Promise<Coordinates | null> => {
    if (locating) return null;

    setLocating(true);
    try {
      const result = await requestPermission('location');
      setPermission(result === 'granted' ? 'granted' : 'off');
      if (result !== 'granted') {
        await showPermissionBlocked('location');
        return null;
      }

      setReadFailed(false);
      const position = await readPosition();
      setLocation(position);
      return position;
    } catch (error) {
      log.warn('locate failed', { error: String(error) });
      setReadFailed(true);
      toast.error(MAP_COPY.locationError);
      return null;
    } finally {
      setLocating(false);
    }
  }, [locating]);

  return { location, locating, permission, readFailed, locate };
};
