import { useState, type ReactNode } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';

import Svg, { Defs, G, Path, RadialGradient, Stop } from 'react-native-svg';

import { layout, space, useTheme } from '@/shared/theme';

import { receiptOutline } from '../utils/receipt';

type ReceiptSurfaceProps = {
  children: ReactNode;
  // The corner glow, like the app's other hero cards.
  glow: string;
  fill?: boolean;
};

const GLOW = 0.14;
// Small corners and a row of bites along every edge, like a perforated ticket.
const SHAPE = {
  corner: space[2],
  bite: space[1] + space.half,
  gap: space[1] + space.half,
  inset: layout.hairline / 2,
};
// Room around the card for the shadow to spill into.
const BLEED = space[4];
// Five faint copies of the outline, each 1 pt lower and 2.5 pt wider: a light lift that
// follows the bites, which a View shadow can't.
const SHADOW = Array.from({ length: 5 }, (_, i) => ({
  dy: 1 + i,
  spread: 2 + i * 2.5,
  opacity: 0.035,
}));

// Drawn as one SVG path, so the bites are real cut-outs over the washed page.
const ReceiptSurface = ({ children, glow, fill = false }: ReceiptSurfaceProps) => {
  const t = useTheme();
  const [size, setSize] = useState({ width: 0, height: 0 });

  const onLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setSize(prev => (prev.width === width && prev.height === height ? prev : { width, height }));
  };

  const outline = size.width ? receiptOutline(size.width, size.height, SHAPE) : null;

  return (
    <View onLayout={onLayout} style={[styles.card, fill ? styles.fill : null]}>
      {outline ? (
        <Svg
          width={size.width + BLEED * 2}
          height={size.height + BLEED * 2}
          style={styles.canvas}
          pointerEvents="none"
        >
          <Defs>
            <RadialGradient id="receipt-glow" cx="100%" cy="0%" rx="70%" ry="45%">
              <Stop offset="0" stopColor={glow} stopOpacity={GLOW} />
              <Stop offset="1" stopColor={glow} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          {SHADOW.map(layer => (
            <Path
              key={layer.dy}
              d={outline}
              transform={`translate(${BLEED} ${BLEED + layer.dy})`}
              fill={t.colors.overlay}
              stroke={t.colors.overlay}
              strokeWidth={layer.spread}
              strokeLinejoin="round"
              opacity={layer.opacity}
            />
          ))}
          <G transform={`translate(${BLEED} ${BLEED})`}>
            <Path
              d={outline}
              fill={t.colors.surfaceRaised}
              stroke={t.colors.border}
              strokeWidth={layout.hairline}
            />
            <Path d={outline} fill="url(#receipt-glow)" />
          </G>
        </Svg>
      ) : null}
      {children}
    </View>
  );
};

export default ReceiptSurface;

const styles = StyleSheet.create({
  // Clears the bites on every side.
  card: { padding: space[4] + space[1] + space.half },
  fill: { flexGrow: 1 },
  canvas: { position: 'absolute', top: -BLEED, left: -BLEED },
});
