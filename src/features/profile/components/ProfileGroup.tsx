import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/shared/components';

import { layout, radius, space, useTheme } from '@/shared/theme';

type ProfileGroupProps = {
  title?: string;
  children: ReactNode;
};

// A small uppercase label over one white card of rows.
const ProfileGroup = ({ title, children }: ProfileGroupProps) => {
  const t = useTheme();

  return (
    <View style={styles.group}>
      {title ? (
        <AppText
          variant="caption"
          tone="secondary"
          accessibilityRole="header"
          style={styles.overline}
        >
          {title}
        </AppText>
      ) : null}
      <View
        style={[
          styles.card,
          { borderColor: t.colors.border, backgroundColor: t.colors.surfaceRaised },
        ]}
      >
        {children}
      </View>
    </View>
  );
};

export default ProfileGroup;

const styles = StyleSheet.create({
  overline: {
    textTransform: 'uppercase',
    letterSpacing: 1,
    paddingHorizontal: space[1],
  },
  group: { gap: space[2] },
  card: { paddingHorizontal: space[3], borderRadius: radius.card, borderWidth: layout.hairline },
});
