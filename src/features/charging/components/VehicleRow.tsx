import { StyleSheet, View } from 'react-native';

import { Car, ChevronRight, Plus } from 'lucide-react-native';

import { AppPressable, AppSkeleton, AppText } from '@/shared/components';

import { vehicleTitle, type Vehicle } from '@/features/vehicles';

import { icon, layout, radius, space, useTheme } from '@/shared/theme';

import { CHARGING_COPY } from '../constants/charging.constants';

type VehicleRowProps = {
  vehicle: Vehicle | null;
  loading: boolean;
  onPress: () => void;
};

const VehicleRow = ({ vehicle, loading, onPress }: VehicleRowProps) => {
  const t = useTheme();
  const Icon = vehicle || loading ? Car : Plus;
  const title = vehicle ? vehicleTitle(vehicle, vehicle.regNo) : CHARGING_COPY.noVehicle;
  const detail = vehicle
    ? [vehicle.regNo, vehicle.capacityKwh ? CHARGING_COPY.battery(vehicle.capacityKwh) : null]
        .filter(Boolean)
        .join(' · ')
    : CHARGING_COPY.noVehicleHint;

  return (
    <AppPressable
      onPress={onPress}
      disabled={loading}
      feedback="opacity"
      accessibilityRole="button"
      accessibilityLabel={`${CHARGING_COPY.vehicle}, ${title}, ${detail}`}
      accessibilityHint={vehicle ? CHARGING_COPY.changeVehicle : undefined}
      style={[
        styles.row,
        styles.card,
        {
          borderColor: t.colors.borderStrong,
          backgroundColor: t.colors.surfaceRaised,
        },
      ]}
    >
      <View style={[styles.center, styles.iconBox, { backgroundColor: t.colors.accentSoft }]}>
        <Icon color={t.colors.accentText} size={icon.control} strokeWidth={icon.stroke} />
      </View>
      <View style={[styles.grow, styles.tight]}>
        {loading ? (
          <>
            <AppSkeleton width={space[12] * 2} height={space[3]} />
            <AppSkeleton width={space[12] * 3} height={space[2] + space[1]} />
          </>
        ) : (
          <>
            <AppText
              variant="subhead"
              numberOfLines={1}
              style={{ fontFamily: t.type.headline.fontFamily }}
            >
              {title}
            </AppText>
            <AppText variant="caption" tone="secondary" numberOfLines={1}>
              {detail}
            </AppText>
          </>
        )}
      </View>
      <ChevronRight color={t.colors.textTertiary} size={icon.meta} strokeWidth={icon.stroke} />
    </AppPressable>
  );
};

export default VehicleRow;

const styles = StyleSheet.create({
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
  card: {
    gap: space[3],
    padding: space[3],
    borderRadius: radius.card,
    borderWidth: layout.hairline,
  },
  iconBox: { width: space[10], height: space[10], borderRadius: radius.control },
  tight: { gap: space.half },
});
