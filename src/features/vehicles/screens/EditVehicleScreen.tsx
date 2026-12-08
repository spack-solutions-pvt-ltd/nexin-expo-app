import { StyleSheet } from 'react-native';

import { Cpu, Hash, Save } from 'lucide-react-native';

import { AppButton, AppDialog, AppFormInput, AppPageHeader, AppScreen } from '@/shared/components';

import EditVehiclePending from '../components/EditVehiclePending';
import FormSection from '../components/FormSection';
import PickedVehicle from '../components/PickedVehicle';
import VehiclePickPanel from '../components/VehiclePickPanel';

import { space } from '@/shared/theme';

import { brand } from '@/core/config';

import {
  EDIT_VEHICLE_COPY,
  MAC_ID_MAX_LENGTH,
  REG_NO_MAX_LENGTH,
  VEHICLES_HREF,
} from '../constants/vehicles.constants';
import { useEditVehicle } from '../hooks/useEditVehicle';

type EditVehicleScreenProps = {
  vehicleId: string;
};

// Edit Vehicle (BLUEPRINT E5): a form, not the wizard. The vehicle card swaps brand, model and
// battery through the pickers; the details are edited in place.
const EditVehicleScreen = ({ vehicleId }: EditVehicleScreenProps) => {
  const edit = useEditVehicle(vehicleId);

  if (edit.picking) {
    return <VehiclePickPanel onPicked={edit.onPicked} onCancel={edit.cancelPicking} />;
  }

  const header = (
    <AppPageHeader
      title={EDIT_VEHICLE_COPY.title}
      subtitle={EDIT_VEHICLE_COPY.subtitle}
      fallbackHref={VEHICLES_HREF.list}
    />
  );

  if (edit.loading || edit.failed || edit.notFound) {
    return (
      <AppScreen scroll wash contentStyle={styles.content}>
        {header}
        <EditVehiclePending
          loading={edit.loading}
          failed={edit.failed}
          errorMessage={edit.errorMessage}
          onRetry={edit.retry}
          onBackToList={edit.backToList}
        />
      </AppScreen>
    );
  }

  return (
    <>
      <AppScreen
        scroll
        wash
        contentStyle={styles.content}
        footer={
          <AppButton
            label={EDIT_VEHICLE_COPY.save}
            icon={Save}
            onPress={edit.submit}
            loading={edit.saving}
            disabled={!edit.canSave}
          />
        }
      >
        {header}

        <FormSection title={EDIT_VEHICLE_COPY.vehicle} step={1}>
          <PickedVehicle title={edit.title} battery={edit.battery} onChange={edit.startPicking} />
        </FormSection>

        <FormSection title={EDIT_VEHICLE_COPY.details} step={2}>
          <AppFormInput
            control={edit.control}
            name="regNo"
            label={EDIT_VEHICLE_COPY.regNo}
            placeholder={brand.regNoPlaceholder}
            icon={Hash}
            autoCapitalize="characters"
            autoCorrect={false}
            maxLength={REG_NO_MAX_LENGTH}
          />
        </FormSection>

        <FormSection title={EDIT_VEHICLE_COPY.autoCharge} step={3}>
          <AppFormInput
            control={edit.control}
            name="macId"
            label={EDIT_VEHICLE_COPY.macId}
            placeholder={EDIT_VEHICLE_COPY.macIdPlaceholder}
            icon={Cpu}
            autoCapitalize="characters"
            autoCorrect={false}
            maxLength={MAC_ID_MAX_LENGTH}
          />
          <AppFormInput
            control={edit.control}
            name="maxAmount"
            label={EDIT_VEHICLE_COPY.maxAmount}
            placeholder={EDIT_VEHICLE_COPY.maxAmountPlaceholder}
            prefix={brand.currency.symbol}
            keyboardType="number-pad"
          />
        </FormSection>
      </AppScreen>

      <AppDialog
        open={edit.leaveOpen}
        title={EDIT_VEHICLE_COPY.discardTitle}
        message={EDIT_VEHICLE_COPY.discardBody}
        confirmLabel={EDIT_VEHICLE_COPY.discard}
        cancelLabel={EDIT_VEHICLE_COPY.keepEditing}
        onConfirm={edit.discard}
        onCancel={edit.keepEditing}
        destructive
      />
    </>
  );
};

export default EditVehicleScreen;

const styles = StyleSheet.create({
  content: { gap: space[4], paddingTop: space[2] },
});
