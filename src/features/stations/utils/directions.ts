import type { Coordinates } from '../types/stations.types';

export type DirectionsPlatform = 'ios' | 'android';

// The web fallback works everywhere.
export function directionsUrls(
  { latitude, longitude }: Coordinates,
  platform: DirectionsPlatform,
): { app: string; web: string } {
  const point = `${latitude},${longitude}`;

  return {
    app: platform === 'ios' ? `maps://?daddr=${point}` : `google.navigation:q=${point}`,
    web: `https://www.google.com/maps/dir/?api=1&destination=${point}`,
  };
}

export function mapsAppUrls({ latitude, longitude }: Coordinates) {
  const point = `${latitude},${longitude}`;

  return {
    apple: `maps://?daddr=${point}`,
    googleIos: `comgooglemaps://?daddr=${point}&directionsmode=driving`,
    googleAndroid: `google.navigation:q=${point}`,
    web: `https://www.google.com/maps/dir/?api=1&destination=${point}`,
  };
}
