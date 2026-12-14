import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { useTheme, withAlpha } from '@/shared/theme';

type BatteryGaugeProps = {
  // 0-100.
  percent: number;
};

const WIDTH = 24;
const HEIGHT = 12;
const BODY = WIDTH - 3;
const STROKE = 1.25;
const PAD = 1.5;
const LOW = 20;
// A small bolt centred on the body.
const BOLT = 'M11.4 2.4 7.6 6.6h2.6l-.8 3 3.8-4.2h-2.6z';

// A battery filled to the car's charge: a blue-to-green bar (amber when low) with a bolt.
const BatteryGauge = ({ percent }: BatteryGaugeProps) => {
  const t = useTheme();
  const level = Math.max(0, Math.min(100, percent));
  const inner = BODY - STROKE - PAD * 2;
  const fillWidth = Math.max(level > 0 ? 2 : 0, (inner * level) / 100);
  const low = level < LOW;
  const [from, to] = low
    ? [t.colors.warning, t.colors.warning]
    : [t.colors.status.connector.charging.main, t.colors.success];

  // Same colours share an id, so rows never pick up each other's gradient.
  const id = low ? 'battery-fill-low' : 'battery-fill';

  return (
    <Svg width={WIDTH} height={HEIGHT} viewBox={`0 0 ${WIDTH} ${HEIGHT}`}>
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor={from} />
          <Stop offset="1" stopColor={to} />
        </LinearGradient>
      </Defs>
      <Rect
        x={STROKE / 2}
        y={STROKE / 2}
        width={BODY - STROKE}
        height={HEIGHT - STROKE}
        rx={3.5}
        fill={withAlpha(t.colors.textPrimary, 0.04)}
        stroke={withAlpha(t.colors.textPrimary, 0.35)}
        strokeWidth={STROKE}
      />
      <Rect
        x={BODY + 0.5}
        y={HEIGHT / 2 - 2.5}
        width={2}
        height={5}
        rx={1}
        fill={withAlpha(t.colors.textPrimary, 0.35)}
      />
      <Rect
        x={STROKE / 2 + PAD}
        y={STROKE / 2 + PAD}
        width={fillWidth}
        height={HEIGHT - STROKE - PAD * 2}
        rx={2}
        fill={`url(#${id})`}
      />
      <Path
        d={BOLT}
        fill={t.colors.onAccent}
        stroke={withAlpha(t.colors.textPrimary, 0.25)}
        strokeWidth={0.4}
      />
    </Svg>
  );
};

export default BatteryGauge;
