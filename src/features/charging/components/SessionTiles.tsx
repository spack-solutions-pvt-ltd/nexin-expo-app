import { StyleSheet, View } from 'react-native';

import {
  Activity,
  BatteryCharging,
  BatteryLow,
  Clock,
  Gauge,
  IndianRupee,
  Plug,
  Timer,
  Zap,
  type LucideIcon,
} from 'lucide-react-native';
import Animated from 'react-native-reanimated';

import BentoTile from './BentoTile';

import { space } from '@/shared/theme';

import { riseIn } from '@/shared/utils/motion';

import type { SessionTile, TileKey } from '../utils/session';

type SessionTilesProps = {
  rows: SessionTile[][];
  // Where the rise-in stagger starts, after what sits above the cards.
  firstIndex: number;
};

const ICONS: Record<TileKey, LucideIcon> = {
  amount: IndianRupee,
  energy: Zap,
  power: Gauge,
  elapsed: Timer,
  initialCharge: BatteryLow,
  evDemand: Activity,
  startedTime: Clock,
  duration: Clock,
  battery: BatteryCharging,
  connector: Plug,
};

const SessionTiles = ({ rows, firstIndex }: SessionTilesProps) =>
  rows.map((row, index) => (
    <Animated.View
      key={row.map(tile => tile.label).join()}
      entering={riseIn(firstIndex + index)}
      style={styles.row}
    >
      {row.map(tile => (
        <BentoTile
          key={tile.label}
          icon={ICONS[tile.key]}
          label={tile.label}
          value={tile.value}
          unit={tile.unit}
          note={tile.note}
          fade={tile.fade}
          style={styles.grow}
        />
      ))}
      {row.length === 1 ? <View style={styles.grow} /> : null}
    </Animated.View>
  ));

export default SessionTiles;

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'stretch', gap: space[2] },
  grow: { flex: 1 },
});
