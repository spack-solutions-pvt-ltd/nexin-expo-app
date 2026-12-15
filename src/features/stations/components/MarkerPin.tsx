import { View } from 'react-native';

import Svg, { Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { space, useTheme } from '@/shared/theme';

type MarkerPinProps = {
  // Keeps each marker's gradient id unique.
  id: string;
  fill: string;
  ink: string;
  selected: boolean;
};

const CORNER_RATIO = 0.3;
const ICON_RATIO = 0.5;

// In the same SVG as the tile so Android's marker snapshot always includes it.
const BOLT_PATH =
  'M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z';
const BOLT_GRID = 24;

// A rounded-square tile in the status colour with a bolt, a white ring and a pointer.
const MarkerPin = ({ id, fill, ink, selected }: MarkerPinProps) => {
  const t = useTheme();

  const ring = space.half;
  const tile = selected ? space[6] + space[1] : space[5];
  const tail = space[1] + space.half / 2;
  const width = tile + ring * 2;
  const height = width + tail;
  const corner = tile * CORNER_RATIO;
  const gradientId = `station-pin-${id}`;
  const bolt = tile * ICON_RATIO;
  const boltScale = bolt / BOLT_GRID;
  const boltOffset = (width - bolt) / 2;

  // One path, so the ring wraps the pointer too.
  const mid = width / 2;
  const pointer = `M ${mid - tail} ${width - ring} L ${mid} ${height - ring} L ${mid + tail} ${width - ring} Z`;

  return (
    <View style={{ width, height }}>
      <Svg width={width} height={height}>
        <Defs>
          <LinearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={t.colors.surface} stopOpacity={0.45} />
            <Stop offset="0.55" stopColor={t.colors.surface} stopOpacity={0.1} />
            <Stop offset="1" stopColor={t.colors.surface} stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Path d={pointer} fill={fill} stroke={t.colors.surface} strokeWidth={ring} />
        <Rect
          x={ring / 2}
          y={ring / 2}
          width={tile + ring}
          height={tile + ring}
          rx={corner + ring / 2}
          fill={fill}
          stroke={t.colors.surface}
          strokeWidth={ring}
        />
        <Rect
          x={ring}
          y={ring}
          width={tile}
          height={tile}
          rx={corner}
          fill={`url(#${gradientId})`}
        />
        <G transform={`translate(${boltOffset} ${boltOffset}) scale(${boltScale})`}>
          <Path d={BOLT_PATH} fill={ink} />
        </G>
      </Svg>
    </View>
  );
};

export default MarkerPin;
