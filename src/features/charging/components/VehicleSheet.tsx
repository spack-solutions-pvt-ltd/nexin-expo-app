import { StyleSheet, View } from 'react-native';

import { Car, Check, Plus } from 'lucide-react-native';

import { AppBadge, AppPressable, AppSheet, AppText } from '@/shared/components';

import { vehicleTitle, type Vehicle } from '@/features/vehicles';

import { icon, layout, radius, space, useTheme } from '@/shared/theme';

import { CHARGING_COPY } from '../constants/charging.constants';

type VehicleSheetProps = {
  open: boolean;
  vehicles: Vehicle[];
  selectedId: string | null;
  onPick: (vehicle: Vehicle) => void;
  onAdd: () => void;
  onClose: () => void;
};

type VehicleOptionProps = {
  vehicle: Vehicle;
  selected: boolean;
  onPress: () => void;
};

const RADIO = 22;
const RADIO_RING = 1.5;
const CHECK = 14;

const VehicleOption = ({ vehicle, selected, onPress }: VehicleOptionProps) => {
  const t = useTheme();
  const title = vehicleTitle(vehicle, vehicle.regNo);
  const detail = [
    vehicle.regNo,
    vehicle.capacityKwh ? CHARGING_COPY.battery(vehicle.capacityKwh) : null,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <AppPressable
      onPress={onPress}
      feedback="opacity"
      haptic="selection"
      accessibilityRole="radio"
      accessibilityLabel={`${title}, ${detail}`}
      accessibilityState={{ checked: selected }}
      style={[
        styles.row,
        styles.option,
        {
          borderColor: selected ? t.colors.accent : t.colors.border,
          backgroundColor: selected ? t.colors.accentSoft : t.colors.surfaceRaised,
        },
      ]}
    >
      <View
        style={[
          styles.center,
          styles.carIcon,
          {
            backgroundColor: selected ? t.colors.surfaceRaised : t.colors.accentSoft,
          },
        ]}
      >
        <Car color={t.colors.accentText} size={icon.control} strokeWidth={icon.stroke} />
      </View>

      <View style={[styles.grow, styles.tight]}>
        <View style={[styles.row, styles.gap]}>
          <AppText
            variant="subhead"
            numberOfLines={1}
            style={[styles.shrink, { fontFamily: t.type.headline.fontFamily }]}
          >
            {title}
          </AppText>
          {vehicle.isPrimary ? <AppBadge label={CHARGING_COPY.primary} /> : null}
        </View>
        <AppText variant="caption" tone="secondary" numberOfLines={1}>
          {detail}
        </AppText>
      </View>

      <View
        style={[
          styles.center,
          styles.radio,
          {
            borderWidth: selected ? 0 : RADIO_RING,
            borderColor: t.colors.borderStrong,
            backgroundColor: selected ? t.colors.accent : 'transparent',
          },
        ]}
      >
        {selected ? <Check color={t.colors.onAccent} size={CHECK} strokeWidth={3} /> : null}
      </View>
    </AppPressable>
  );
};

const VehicleSheet = ({
  open,
  vehicles,
  selectedId,
  onPick,
  onAdd,
  onClose,
}: VehicleSheetProps) => {
  const t = useTheme();

  return (
    <AppSheet
      open={open}
      onClose={onClose}
      title={CHARGING_COPY.selectVehicle}
      description={vehicles.length ? CHARGING_COPY.selectVehicleBody : CHARGING_COPY.noVehiclesBody}
    >
      <View style={styles.gap}>
        {vehicles.map(vehicle => (
          <VehicleOption
            key={vehicle.id}
            vehicle={vehicle}
            selected={vehicle.id === selectedId}
            onPress={() => onPick(vehicle)}
          />
        ))}

        <AppPressable
          onPress={onAdd}
          feedback="opacity"
          accessibilityRole="button"
          accessibilityLabel={CHARGING_COPY.addVehicle}
          style={[styles.row, styles.centerRow, styles.add, { borderColor: t.colors.borderStrong }]}
        >
          <Plus color={t.colors.accentText} size={icon.meta} strokeWidth={2} />
          <AppText
            variant="subhead"
            style={{ color: t.colors.accentText, fontFamily: t.type.headline.fontFamily }}
          >
            {CHARGING_COPY.addVehicle}
          </AppText>
        </AppPressable>
      </View>
    </AppSheet>
  );
};

export default VehicleSheet;

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  centerRow: {
    justifyContent: 'center',
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  grow: {
    flex: 1,
  },
  shrink: {
    flexShrink: 1,
  },
  option: {
    gap: space[3],
    padding: space[3],
    borderRadius: radius.card,
    borderWidth: layout.selectedBorder,
  },
  carIcon: { width: space[12], height: space[12], borderRadius: radius.control },
  tight: { gap: space.half },
  gap: { gap: space[2] },
  radio: { width: RADIO, height: RADIO, borderRadius: radius.pill },
  add: {
    gap: space[2],
    minHeight: layout.minTouch + space[2],
    borderRadius: radius.card,
    borderWidth: RADIO_RING,
    borderStyle: 'dashed',
  },
});
