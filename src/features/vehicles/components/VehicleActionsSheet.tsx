import { StyleSheet, View } from 'react-native';

import { Pencil, Star, Trash2, type LucideIcon } from 'lucide-react-native';

import { AppPressable, AppSheet, AppText } from '@/shared/components';

import { icon, layout, radius, space, useTheme } from '@/shared/theme';

import { VEHICLES_COPY } from '../constants/vehicles.constants';

type VehicleActionsSheetProps = {
  open: boolean;
  title: string;
  isPrimary: boolean;
  onClose: () => void;
  onEdit: () => void;
  onMakePrimary: () => void;
  onDelete: () => void;
};

type ActionProps = {
  icon: LucideIcon;
  label: string;
  danger?: boolean;
  onPress: () => void;
};

const Action = ({ icon: Icon, label, danger, onPress }: ActionProps) => {
  const t = useTheme();
  const ink = danger ? t.colors.dangerText : t.colors.textPrimary;

  return (
    <AppPressable
      onPress={onPress}
      feedback="opacity"
      haptic="selection"
      accessibilityRole="button"
      accessibilityLabel={label}
      style={[styles.row, styles.action]}
    >
      <View
        style={[
          styles.center,
          styles.tile,
          {
            backgroundColor: danger ? t.colors.dangerSoft : t.colors.surfaceSunken,
          },
        ]}
      >
        <Icon color={ink} size={icon.meta} strokeWidth={icon.stroke} />
      </View>
      <AppText variant="subhead" style={{ fontFamily: t.type.headline.fontFamily, color: ink }}>
        {label}
      </AppText>
    </AppPressable>
  );
};

// Edit, Make primary (unless it already is) and Delete for one vehicle.
const VehicleActionsSheet = ({
  open,
  title,
  isPrimary,
  onClose,
  onEdit,
  onMakePrimary,
  onDelete,
}: VehicleActionsSheetProps) => {
  return (
    <AppSheet open={open} onClose={onClose} title={title}>
      <View style={styles.list}>
        <Action icon={Pencil} label={VEHICLES_COPY.edit} onPress={onEdit} />
        {isPrimary ? null : (
          <Action icon={Star} label={VEHICLES_COPY.makePrimary} onPress={onMakePrimary} />
        )}
        <Action icon={Trash2} label={VEHICLES_COPY.delete} danger onPress={onDelete} />
      </View>
    </AppSheet>
  );
};

export default VehicleActionsSheet;

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  action: { gap: space[3], minHeight: layout.minTouch + space[1] },
  tile: { width: space[8] + space[1], height: space[8] + space[1], borderRadius: radius.control },
  list: { gap: space[1] },
});
