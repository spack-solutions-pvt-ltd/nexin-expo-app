import { StyleSheet, View } from 'react-native';

import { AppButton, AppSheet } from '@/shared/components';

import { space } from '@/shared/theme';

import { STOP_COPY } from '../constants/charging.constants';

type StopSheetProps = {
  open: boolean;
  amount: string;
  kwh: string;
  onConfirm: () => void;
  onClose: () => void;
};

const StopSheet = ({ open, amount, kwh, onConfirm, onClose }: StopSheetProps) => {
  return (
    <AppSheet
      open={open}
      onClose={onClose}
      title={STOP_COPY.confirmTitle}
      description={STOP_COPY.confirmBody(amount, kwh)}
    >
      <View style={styles.actions}>
        <AppButton label={STOP_COPY.confirm} variant="danger" onPress={onConfirm} fullWidth />
        <AppButton label={STOP_COPY.keepCharging} variant="ghost" onPress={onClose} fullWidth />
      </View>
    </AppSheet>
  );
};

export default StopSheet;

const styles = StyleSheet.create({
  actions: { gap: space[2] },
});
