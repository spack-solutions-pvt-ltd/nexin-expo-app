import { StyleSheet, View } from 'react-native';

import Svg, { Circle, G, Path } from 'react-native-svg';

import { AppText } from '@/shared/components';

import { layout, radius, space, useTheme, withAlpha } from '@/shared/theme';

type MarkerPinProps = {
  // "2/4", "4", or null for the chip alone.
  text: string | null;
  fill: string;
  ink: string;
  selected: boolean;
};

// Lucide's PlugZap, drawn in the chip's own SVG so Android's marker snapshot always has it.
const PLUG_PATHS = [
  'M6.3 20.3a2.4 2.4 0 0 0 3.4 0L12 18l-6-6-2.3 2.3a2.4 2.4 0 0 0 0 3.4Z',
  'm2 22 3-3',
  'M7.5 13.5 10 11',
  'M10.5 16.5 13 14',
  'm18 3-4 4h6l-4 4',
];
const ICON_GRID = 24;
const ICON_RATIO = 0.58;
// Chip sizes at rest and selected; odd sizes so the plug sits on whole pixels.
const CHIP = 22;
const CHIP_SELECTED = 28;
const INSET = space.half + 1;
// The pointer is a rotated square centred on the capsule's bottom edge; the capsule hides its top half.
const TAIL = space[2] + space.half;
const TAIL_DROP = TAIL * Math.SQRT1_2;

const MarkerPin = ({ text, fill, ink, selected }: MarkerPinProps) => {
  const t = useTheme();
  const chip = selected ? CHIP_SELECTED : CHIP;
  const icon = chip * ICON_RATIO;
  const iconOffset = (chip - icon) / 2;

  // Selected flips: a solid status-colour capsule with a light chip.
  const capsule = selected
    ? { backgroundColor: fill, borderColor: fill }
    : { backgroundColor: t.colors.surfaceRaised, borderColor: t.colors.borderStrong };
  const chipFill = selected ? t.colors.surfaceRaised : fill;
  const chipInk = selected ? fill : ink;
  const lead = selected ? ink : t.colors.textPrimary;
  const rest = selected ? withAlpha(ink, 0.72) : t.colors.textSecondary;

  const [free, total] = text?.split('/') ?? [];

  return (
    <View style={styles.wrap}>
      <View style={[styles.tail, capsule]} />
      <View style={[styles.capsule, text ? styles.withText : null, capsule]}>
        <Svg width={chip} height={chip}>
          <Circle cx={chip / 2} cy={chip / 2} r={chip / 2} fill={chipFill} />
          <G
            transform={`translate(${iconOffset} ${iconOffset}) scale(${icon / ICON_GRID})`}
            fill="none"
            stroke={chipInk}
            strokeWidth={2.25}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            {PLUG_PATHS.map(d => (
              <Path key={d} d={d} />
            ))}
          </G>
        </Svg>
        {text ? (
          <AppText
            variant={selected ? 'subhead' : 'caption'}
            tabular
            maxFontSizeMultiplier={1}
            style={{ fontFamily: t.type.headline.fontFamily, color: lead }}
          >
            {free}
            {total ? (
              <AppText
                variant={selected ? 'subhead' : 'caption'}
                tabular
                maxFontSizeMultiplier={1}
                style={{ color: rest }}
              >
                /{total}
              </AppText>
            ) : null}
          </AppText>
        ) : null}
      </View>
    </View>
  );
};

export default MarkerPin;

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    // Room for the pointer's lower half, so Android's snapshot doesn't clip it.
    paddingBottom: TAIL_DROP,
  },
  capsule: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: INSET,
    borderRadius: radius.pill,
    borderWidth: layout.hairline,
  },
  withText: {
    gap: space[1] + space.half,
    paddingRight: space[2] + space.half,
  },
  tail: {
    position: 'absolute',
    bottom: TAIL_DROP - TAIL / 2,
    width: TAIL,
    height: TAIL,
    borderRightWidth: layout.hairline,
    borderBottomWidth: layout.hairline,
    transform: [{ rotate: '45deg' }],
  },
});
