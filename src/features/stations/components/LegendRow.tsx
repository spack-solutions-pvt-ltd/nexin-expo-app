import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/shared/components';

import { layout, radius, space, useTheme } from '@/shared/theme';

type LegendRowProps = {
  // The box on the left (LEGEND_BOX); text only without one.
  mark?: ReactNode;
  title: string;
  body: string;
  titleColor?: string;
};

// One row of the status guide: its box, its name and what it means.
const LegendRow = ({ mark, title, body, titleColor }: LegendRowProps) => {
  const t = useTheme();

  return (
    <View
      accessible
      accessibilityLabel={`${title}. ${body}`}
      style={[
        styles.card,
        { borderColor: t.colors.border, backgroundColor: t.colors.surfaceRaised },
      ]}
    >
      {mark}
      <View style={styles.text}>
        <AppText
          variant="caption"
          numberOfLines={1}
          style={[
            { fontFamily: t.type.headline.fontFamily },
            titleColor ? { color: titleColor } : null,
          ]}
        >
          {title}
        </AppText>
        <AppText variant="caption" tone="tertiary" numberOfLines={2}>
          {body}
        </AppText>
      </View>
    </View>
  );
};

export default LegendRow;

const styles = StyleSheet.create({
  // Grows so both tiles in a row are the same height.
  card: {
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[2],
    paddingHorizontal: space[2] + space.half,
    paddingVertical: space[2],
    borderRadius: radius.control,
    borderWidth: layout.hairline,
  },
  text: { flex: 1 },
});
