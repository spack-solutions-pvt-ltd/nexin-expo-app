import { StyleSheet, View } from 'react-native';

import LegendRow from './LegendRow';

import { LEGEND_BOX } from '../constants/stations.constants';

type StatusLegendItemProps = {
  color: string;
  label: string;
  description: string;
};

const SIZE = LEGEND_BOX;
// A flat rounded square, like AppStatusDot on the cards.
const CORNER = Math.round(SIZE / 4);

const StatusLegendItem = ({ color, label, description }: StatusLegendItemProps) => (
  <LegendRow
    mark={<View style={[styles.box, { backgroundColor: color }]} />}
    title={label}
    body={description}
  />
);

export default StatusLegendItem;

const styles = StyleSheet.create({
  box: { width: SIZE, height: SIZE, borderRadius: CORNER },
});
