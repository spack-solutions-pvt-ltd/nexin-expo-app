import { StyleSheet, View } from 'react-native';

import Animated from 'react-native-reanimated';

import { AppText } from '@/shared/components';

import { layout, radius, space, useTheme } from '@/shared/theme';

import { riseIn } from '@/shared/utils/motion';

export type InvoiceLine = {
  label: string;
  value: string | null;
  strong?: boolean;
  divider?: boolean;
};

type InvoiceSectionProps = {
  title: string;
  lines: InvoiceLine[];
  step: number;
};

// A small uppercase label over one white card of label / value lines. Lines without a value
// are left out; a card with nothing to show disappears.
const InvoiceSection = ({ title, lines, step }: InvoiceSectionProps) => {
  const t = useTheme();
  const shown = lines.filter(line => line.value !== null && line.value !== '');
  if (!shown.length) return null;

  return (
    <Animated.View entering={riseIn(step)} style={styles.section}>
      <AppText
        variant="caption"
        tone="secondary"
        accessibilityRole="header"
        style={styles.overline}
      >
        {title}
      </AppText>
      <View
        style={[
          styles.card,
          { borderColor: t.colors.border, backgroundColor: t.colors.surfaceRaised },
        ]}
      >
        {shown.map((line, index) => (
          <View
            key={line.label}
            accessible
            accessibilityLabel={`${line.label}, ${line.value}`}
            style={[
              styles.row,
              index && line.divider ? styles.divided : null,
              {
                borderTopColor: t.colors.border,
              },
            ]}
          >
            <AppText
              variant="caption"
              tone={line.strong ? 'primary' : 'secondary'}
              style={[
                styles.label,
                line.strong ? { fontFamily: t.type.headline.fontFamily } : null,
              ]}
            >
              {line.label}
            </AppText>
            <AppText
              variant={line.strong ? 'subhead' : 'caption'}
              tabular
              style={[styles.value, { fontFamily: t.type.headline.fontFamily }]}
            >
              {line.value}
            </AppText>
          </View>
        ))}
      </View>
    </Animated.View>
  );
};

export default InvoiceSection;

const styles = StyleSheet.create({
  overline: {
    textTransform: 'uppercase',
    letterSpacing: 1,
    paddingHorizontal: space[1],
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space[3],
    paddingVertical: space[2] + space.half,
    borderTopWidth: 0,
  },
  label: {
    flexShrink: 0,
  },
  value: {
    flex: 1,
    textAlign: 'right',
  },
  section: { gap: space[2] },
  card: {
    paddingHorizontal: space[3],
    paddingVertical: space[1],
    borderRadius: radius.card,
    borderWidth: layout.hairline,
  },
  divided: { borderTopWidth: layout.hairline },
});
