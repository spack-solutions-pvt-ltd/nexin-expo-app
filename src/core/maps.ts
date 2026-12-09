import { Platform, TurboModuleRegistry } from 'react-native';

import { googleMapsOnAndroid } from '@/core/config';

export type MapsSupport = 'ready' | 'needs-rebuild' | 'needs-key';

// No native module (old dev build, Expo Go) or no Android key would crash maps.
function detectMapsSupport(): MapsSupport {
  if (!TurboModuleRegistry.get('RNMapsAirModule')) return 'needs-rebuild';
  if (Platform.OS === 'android' && !googleMapsOnAndroid) return 'needs-key';
  return 'ready';
}

export const mapsSupport: MapsSupport = detectMapsSupport();
