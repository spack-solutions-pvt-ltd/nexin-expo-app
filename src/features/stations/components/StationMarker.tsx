import { useEffect, useState } from 'react';

import { Marker } from 'react-native-maps';

import MarkerPin from './MarkerPin';

import { useTheme } from '@/shared/theme';

import { MAP_COPY, MARKER_TRACK_MS } from '../constants/stations.constants';
import type { StationPin } from '../types/stations.types';
import { pinColorKey, pinConnectorText, STATUS_LABEL } from '../utils/status';

type StationMarkerProps = {
  pin: StationPin;
  selected: boolean;
  onPress: (pin: StationPin) => void;
};

const connectorsLabel = ({
  availableConnectors: available,
  totalConnectors: total,
}: StationPin) => {
  if (total === null || total <= 0) return null;
  if (available === null) return MAP_COPY.connectorCount(total);
  return MAP_COPY.connectorsFree(Math.max(0, Math.min(available, total)), total);
};

const StationMarker = ({ pin, selected, onPress }: StationMarkerProps) => {
  const t = useTheme();
  const key = pinColorKey(pin.status);
  const fill = t.colors.connector[key];
  const ink = t.colors.onConnector[key];
  const text = pinConnectorText(pin);

  // Android redraws custom markers every frame while tracking; stop once painted.
  const look = `${t.scheme}-${fill}-${selected}-${text}`;
  const [paintedLook, setPaintedLook] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setPaintedLook(look), MARKER_TRACK_MS);
    return () => clearTimeout(timer);
  }, [look]);

  const label = [pin.name, STATUS_LABEL[pin.status], connectorsLabel(pin)]
    .filter(Boolean)
    .join(', ');

  return (
    <Marker
      coordinate={{ latitude: pin.latitude, longitude: pin.longitude }}
      anchor={{ x: 0.5, y: 1 }}
      tracksViewChanges={paintedLook !== look}
      zIndex={selected ? 2 : 1}
      onPress={() => onPress(pin)}
      accessibilityLabel={label}
    >
      <MarkerPin text={text} fill={fill} ink={ink} selected={selected} />
    </Marker>
  );
};

export default StationMarker;
