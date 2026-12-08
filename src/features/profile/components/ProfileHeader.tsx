import { StyleSheet, View } from 'react-native';

import { AppPressable, AppText } from '@/shared/components';

import ProfileGlyph from './ProfileGlyph';

import { radius, space, useTheme } from '@/shared/theme';

import { PROFILE_COPY } from '../constants/profile.constants';

type ProfileHeaderProps = {
  userId: string | null;
  onNotifications: () => void;
};

// The tab title over the user id, with the notifications bell on the right.
const ProfileHeader = ({ userId, onNotifications }: ProfileHeaderProps) => {
  const t = useTheme();

  return (
    <View style={styles.row}>
      <View style={styles.titles}>
        <AppText variant="title3" accessibilityRole="header">
          {PROFILE_COPY.title}
        </AppText>
        {userId ? (
          <AppText variant="caption" tone="secondary" tabular>
            {PROFILE_COPY.userId(userId)}
          </AppText>
        ) : null}
      </View>
      <AppPressable
        onPress={onNotifications}
        haptic="light"
        hitSlop={space[1]}
        accessibilityRole="button"
        accessibilityLabel={PROFILE_COPY.notifications}
        style={[
          styles.bell,
          {
            borderWidth: t.layout.hairline,
            borderColor: t.colors.border,
            backgroundColor: t.colors.surfaceRaised,
          },
        ]}
      >
        <ProfileGlyph name="bell" color={t.colors.textPrimary} size={t.icon.control} />
      </AppPressable>
    </View>
  );
};

export default ProfileHeader;

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space[3] },
  titles: { flex: 1, gap: space[1] / 2 },
  bell: {
    width: space[10],
    height: space[10],
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
