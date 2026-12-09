import { StyleSheet, View } from 'react-native';

import { Pencil } from 'lucide-react-native';

import { AppPressable, AppText } from '@/shared/components';

import { icon, layout, radius, space, useTheme } from '@/shared/theme';

import { PROFILE_COPY } from '../constants/profile.constants';

type ProfileHeroProps = {
  name: string;
  initials: string;
  email: string | null;
  phone: string | null;
  onEdit: () => void;
};

// The account card: initials, name, email (or a quiet "No email provided") and phone, with the
// edit button. Plain white, sitting on the screen's brand wash.
const ProfileHero = ({ name, initials, email, phone, onEdit }: ProfileHeroProps) => {
  const t = useTheme();

  return (
    <View
      style={[
        styles.card,
        styles.row,
        {
          borderColor: t.colors.border,
          backgroundColor: t.colors.surfaceRaised,
        },
      ]}
    >
      <View style={[styles.center, styles.avatar, { backgroundColor: t.colors.accentSoft }]}>
        <AppText variant="headline" tone="accent">
          {initials || '·'}
        </AppText>
      </View>

      <View style={[styles.grow, styles.tight]}>
        <AppText
          variant="subhead"
          numberOfLines={1}
          style={{ fontFamily: t.type.headline.fontFamily }}
        >
          {name}
        </AppText>
        <AppText variant="caption" tone={email ? 'secondary' : 'tertiary'} numberOfLines={1}>
          {email ?? PROFILE_COPY.noEmail}
        </AppText>
        {phone ? (
          <AppText variant="caption" tone="secondary" tabular numberOfLines={1}>
            {phone}
          </AppText>
        ) : null}
      </View>

      <AppPressable
        onPress={onEdit}
        haptic="light"
        hitSlop={space[2]}
        accessibilityRole="button"
        accessibilityLabel={PROFILE_COPY.editProfile}
        style={[
          styles.center,
          styles.edit,
          {
            borderColor: t.colors.border,
            backgroundColor: t.colors.surface,
          },
        ]}
      >
        <Pencil color={t.colors.textPrimary} size={icon.meta} strokeWidth={icon.stroke} />
      </AppPressable>
    </View>
  );
};

export default ProfileHero;

const styles = StyleSheet.create({
  card: {
    overflow: 'hidden',
    gap: space[3],
    padding: space[3],
    borderRadius: radius.card,
    borderWidth: layout.hairline,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  grow: {
    flex: 1,
  },
  avatar: { width: space[12], height: space[12], borderRadius: radius.pill },
  tight: { gap: space.half },
  edit: {
    width: space[8] + space[1],
    height: space[8] + space[1],
    borderRadius: radius.pill,
    borderWidth: layout.hairline,
  },
});
