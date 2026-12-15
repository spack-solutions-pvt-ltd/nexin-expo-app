import { StyleSheet, View } from 'react-native';

import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import LegendRow from './LegendRow';

import { useTheme, withAlpha } from '@/shared/theme';

import { LEGEND_BOX } from '../constants/stations.constants';

type StatusLegendItemProps = {
  color: string;
  label: string;
  description: string;
  // The box's gradient runs from this to color.
  tint?: string;
};

const SIZE = LEGEND_BOX;
// A rounded square, like AppStatusDot on the cards.
const CORNER = Math.round(SIZE / 4);
const SHEEN = 0.28;

// A status in the guide, drawn as the access badge is: a filled gradient box with a sheen.
const StatusLegendItem = ({ color, label, description, tint = color }: StatusLegendItemProps) => {
  const t = useTheme();
  const id = `legend-${label.replace(/\W/g, '')}`;

  const box = (
    <View style={[styles.box, { boxShadow: `0 2px 6px ${withAlpha(color, 0.35)}` }]}>
      <Svg width={SIZE} height={SIZE}>
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={tint} />
            <Stop offset="1" stopColor={color} />
          </LinearGradient>
          <LinearGradient id={`${id}-sheen`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={t.colors.onAccent} stopOpacity={SHEEN} />
            <Stop offset="0.5" stopColor={t.colors.onAccent} stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Rect width={SIZE} height={SIZE} rx={CORNER} fill={`url(#${id})`} />
        <Rect width={SIZE} height={SIZE} rx={CORNER} fill={`url(#${id}-sheen)`} />
      </Svg>
    </View>
  );

  return <LegendRow mark={box} title={label} body={description} />;
};

export default StatusLegendItem;

const styles = StyleSheet.create({
  box: { width: SIZE, height: SIZE, borderRadius: CORNER },
});
