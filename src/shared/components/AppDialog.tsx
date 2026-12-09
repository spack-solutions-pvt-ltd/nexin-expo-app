import { Modal, StyleSheet, View } from 'react-native';

import type { LucideIcon } from 'lucide-react-native';

import AppButton from './AppButton';
import AppText from './AppText';

import { icon, layout, radius, space, useTheme } from '@/shared/theme';

import { haptics } from '@/shared/utils/haptics';

export type AppDialogProps = {
  open: boolean;
  title: string;
  message?: string;
  confirmLabel: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel?: () => void;
  // Fires once the dialog is fully gone; iOS can't present anything (a browser) before that.
  onClosed?: () => void;
  destructive?: boolean;
  loading?: boolean;
  icon?: LucideIcon;
};

const AppDialog = ({
  open,
  title,
  message,
  confirmLabel,
  cancelLabel = 'Cancel',
  onConfirm,
  onCancel,
  onClosed,
  destructive,
  loading,
  icon: Icon,
}: AppDialogProps) => {
  const t = useTheme();

  return (
    <Modal
      visible={open}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onCancel}
      onDismiss={onClosed}
      onShow={() => {
        if (destructive) haptics.warning();
      }}
    >
      <View style={[styles.backdrop, { backgroundColor: t.colors.overlay }]}>
        <View
          accessibilityViewIsModal
          accessibilityRole="alert"
          style={[
            styles.card,
            { backgroundColor: t.colors.surfaceRaised, borderColor: t.colors.border },
          ]}
        >
          {Icon ? (
            <View
              style={[
                styles.icon,
                { backgroundColor: destructive ? t.colors.dangerSoft : t.colors.accentSoft },
              ]}
            >
              <Icon
                color={destructive ? t.colors.dangerText : t.colors.accentText}
                size={icon.nav}
                strokeWidth={icon.stroke}
              />
            </View>
          ) : null}
          <AppText variant="headline">{title}</AppText>
          {message ? (
            <AppText variant="body" tone="secondary">
              {message}
            </AppText>
          ) : null}
          <View style={styles.actions}>
            <AppButton
              label={confirmLabel}
              onPress={onConfirm}
              variant={destructive ? 'danger' : 'primary'}
              haptic={destructive ? 'warning' : 'light'}
              loading={loading}
            />
            {onCancel ? (
              <AppButton
                label={cancelLabel}
                onPress={onCancel}
                variant="secondary"
                haptic={false}
              />
            ) : null}
          </View>
        </View>
      </View>
    </Modal>
  );
};

export default AppDialog;

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: layout.screenPadding,
  },
  card: {
    width: '100%',
    // Stays a dialog on tablets instead of stretching edge to edge.
    maxWidth: 400,
    borderRadius: radius.card,
    borderWidth: layout.hairline,
    padding: space[6],
    gap: space[2],
  },
  icon: {
    width: space[12],
    height: space[12],
    borderRadius: radius.pill,
    marginBottom: space[2],
    alignItems: 'center',
    justifyContent: 'center',
  },
  actions: { gap: space[2], marginTop: space[4] },
});
