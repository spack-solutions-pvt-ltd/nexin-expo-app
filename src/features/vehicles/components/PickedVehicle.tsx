import { StyleSheet, View } from 'react-native';

import { AppButton, AppText } from '@/shared/components';

import VehicleArt from './VehicleArt';

import { radius, space, useTheme } from '@/shared/theme';

import { EDIT_VEHICLE_COPY } from '../constants/vehicles.constants';

type PickedVehicleProps = {
  title: string;
  battery: string;
  onChange: () => void;
};

// The chosen brand and model with its battery, and Change to pick again.
const PickedVehicle = ({ title, battery, onChange }: PickedVehicleProps) => {
  const t = useTheme();

  return (
    <View style={styles.row}>
      <View style={[styles.art, { backgroundColor: t.colors.accentSoft }]}>
        <VehicleArt width={space[10] + space[2]} />
      </View>
      <View style={styles.text}>
        <AppText
          variant="subhead"
          numberOfLines={1}
          style={{ fontFamily: t.type.headline.fontFamily }}
        >
          {title}
        </AppText>
        <AppText variant="caption" tone="secondary" tabular>
          {`${EDIT_VEHICLE_COPY.battery} · ${battery}`}
        </AppText>
      </View>
      <AppButton
        label={EDIT_VEHICLE_COPY.change}
        variant="secondary"
        size="medium"
        onPress={onChange}
      />
    </View>
  );
};

export default PickedVehicle;

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space[3] },
  art: {
    width: space[12] + space[2],
    height: space[10],
    borderRadius: radius.control,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { flex: 1, gap: space[1] / 2 },
});
