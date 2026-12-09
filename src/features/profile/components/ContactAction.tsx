import { StyleSheet, View } from 'react-native';

import { BadgeCheck } from 'lucide-react-native';

import { AppPressable, AppText } from '@/shared/components';

import { icon, radius, space, useTheme } from '@/shared/theme';

import { EDIT_COPY } from '../constants/profile.constants';

type ContactActionProps = {
  status: 'verify' | 'verified' | null;
  label: string;
  onVerify: () => void;
};

// "Verify" while a changed contact still needs its code, a green "Verified" once it has one.
const ContactAction = ({ status, label, onVerify }: ContactActionProps) => {
  const t = useTheme();
  if (!status) return null;

  if (status === 'verified') {
    return (
      <View
        accessible
        accessibilityLabel={`${label} ${EDIT_COPY.verified}`}
        style={styles.verified}
      >
        <BadgeCheck color={t.colors.successText} size={icon.meta} strokeWidth={icon.stroke} />
        <AppText variant="caption" style={{ color: t.colors.successText }}>
          {EDIT_COPY.verified}
        </AppText>
      </View>
    );
  }

  return (
    <AppPressable
      onPress={onVerify}
      haptic="light"
      hitSlop={space[3]}
      accessibilityRole="button"
      accessibilityLabel={`${EDIT_COPY.verify} ${label}`}
      style={[styles.verify, { backgroundColor: t.colors.accentSoft }]}
    >
      <AppText variant="caption" tone="accent" style={{ fontFamily: t.type.headline.fontFamily }}>
        {EDIT_COPY.verify}
      </AppText>
    </AppPressable>
  );
};

export default ContactAction;

const styles = StyleSheet.create({
  verified: { flexDirection: 'row', alignItems: 'center', gap: space[1] },
  verify: {
    paddingHorizontal: space[3],
    paddingVertical: space[1] + space.half,
    borderRadius: radius.pill,
  },
});
