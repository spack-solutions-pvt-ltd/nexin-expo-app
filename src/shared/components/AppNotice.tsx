import { StyleSheet, View } from 'react-native';

import type { LucideIcon } from 'lucide-react-native';

import AppButton from './AppButton';
import AppText from './AppText';

import { icon as iconSize, radius, space, useTheme } from '@/shared/theme';

export type NoticeTone = 'success' | 'warning' | 'danger' | 'info';

export type AppNoticeProps = {
  tone: NoticeTone;
  icon?: LucideIcon;
  title?: string;
  body?: string;
  action?: { label: string; onPress: () => void };
  // Announced by screen readers as soon as it appears.
  alert?: boolean;
  testID?: string;
};

// A tinted box for a state the user should notice. With a title the title takes the tone and
// the body stays grey; a single message takes the tone itself.
const AppNotice = ({ tone, icon: Icon, title, body, action, alert, testID }: AppNoticeProps) => {
  const t = useTheme();
  const c = t.colors;
  const tones = {
    success: { bg: c.successSoft, ink: c.successText },
    warning: { bg: c.warningSoft, ink: c.warningText },
    danger: { bg: c.dangerSoft, ink: c.dangerText },
    info: { bg: c.accentSoft, ink: c.accentText },
  };
  const { bg, ink } = tones[tone];
  const box = { testID, accessibilityRole: alert ? ('alert' as const) : undefined };

  if (title) {
    const text = (
      <>
        <AppText variant="subhead" style={{ color: ink, fontFamily: t.type.headline.fontFamily }}>
          {title}
        </AppText>
        {body ? (
          <AppText variant="caption" tone="secondary">
            {body}
          </AppText>
        ) : null}
      </>
    );

    if (!Icon) {
      return (
        <View {...box} style={[styles.box, styles.stack, { backgroundColor: bg }]}>
          {text}
        </View>
      );
    }

    return (
      <View {...box} style={[styles.box, styles.row, styles.iconRow, { backgroundColor: bg }]}>
        <Icon color={ink} size={iconSize.control} strokeWidth={iconSize.stroke} />
        <View style={styles.titled}>{text}</View>
      </View>
    );
  }

  return (
    <View
      {...box}
      style={[
        styles.box,
        styles.row,
        styles.message,
        action ? styles.withAction : null,
        { backgroundColor: bg },
      ]}
    >
      {Icon ? <Icon color={ink} size={iconSize.meta} strokeWidth={iconSize.stroke} /> : null}
      <AppText variant="caption" style={[styles.grow, { color: ink }]}>
        {body}
      </AppText>
      {action ? (
        <AppButton
          label={action.label}
          variant="secondary"
          size="medium"
          onPress={action.onPress}
          style={styles.action}
        />
      ) : null}
    </View>
  );
};

export default AppNotice;

const styles = StyleSheet.create({
  box: { padding: space[3], borderRadius: radius.control },
  row: { flexDirection: 'row', alignItems: 'center' },
  stack: { gap: space[1] },
  iconRow: { gap: space[3] },
  titled: { flex: 1, gap: space[1] / 2 },
  message: { gap: space[2] },
  // The button is taller than the text, so the box hugs it more tightly.
  withAction: { padding: space[2], paddingLeft: space[3] },
  // gap (8) + 4 = 12 between the message and its button.
  action: { marginLeft: space[1] },
  grow: { flex: 1 },
});
