import { useState } from 'react';
import { StyleSheet, View, useWindowDimensions, type LayoutChangeEvent } from 'react-native';

import Animated from 'react-native-reanimated';

import { AppText } from '@/shared/components';

import LiveValue from './LiveValue';
import RadialBars from './RadialBars';

import { space } from '@/shared/theme';

import { riseIn } from '@/shared/utils/motion';

import type { RingCenter } from '../utils/session';

type SessionRingProps = {
  center: RingCenter;
  live: boolean;
};

const RING_MIN = 160;
const RING_MAX = 230;

// The circular bar takes the spare height, centred, with the charging percentage in the middle.
const SessionRing = ({ center, live }: SessionRingProps) => {
  const { width } = useWindowDimensions();
  const [height, setHeight] = useState(0);
  const ring = Math.round(Math.max(RING_MIN, Math.min(RING_MAX, width * 0.5, height - space[4])));
  const onLayout = (event: LayoutChangeEvent) => setHeight(event.nativeEvent.layout.height);

  return (
    <Animated.View
      entering={riseIn(1)}
      onLayout={onLayout}
      accessible
      accessibilityLabel={`${center.value}, ${center.caption}`}
      style={[styles.center, styles.grow]}
    >
      <RadialBars
        progress={center.progress}
        size={ring}
        tone={live ? 'accent' : 'success'}
        live={live}
      >
        <View style={[styles.center, styles.text]}>
          <LiveValue variant="display" numberOfLines={1} adjustsFontSizeToFit>
            {center.value}
          </LiveValue>
          <AppText variant="subhead" tone="secondary" tabular numberOfLines={1}>
            {center.caption}
          </AppText>
        </View>
      </RadialBars>
    </Animated.View>
  );
};

export default SessionRing;

const styles = StyleSheet.create({
  grow: { flex: 1 },
  center: { alignItems: 'center', justifyContent: 'center' },
  text: { gap: space[1] / 2 },
});
