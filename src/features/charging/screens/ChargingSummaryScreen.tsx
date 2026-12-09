import { StyleSheet } from 'react-native';

import { router } from 'expo-router';
import { MapPin, ScanLine } from 'lucide-react-native';
import Animated from 'react-native-reanimated';

import { AppScreen } from '@/shared/components';

import ChargeInputCard from '../components/ChargeInputCard';
import ChargerCard from '../components/ChargerCard';
import EstimateCard from '../components/EstimateCard';
import InsufficientBalanceSheet from '../components/InsufficientBalanceSheet';
import PreparingSheet from '../components/PreparingSheet';
import SetupHeader from '../components/SetupHeader';
import SetupStatus from '../components/SetupStatus';
import StartFooter from '../components/StartFooter';
import VehicleRow from '../components/VehicleRow';
import VehicleSheet from '../components/VehicleSheet';

import { space } from '@/shared/theme';

import { formatPaise } from '@/shared/utils/money';
import { riseIn } from '@/shared/utils/motion';

import { CHARGING_COPY, CHARGING_HREF } from '../constants/charging.constants';
import { useChargingSummary } from '../hooks/useChargingSummary';

type ChargingSummaryScreenProps = {
  chargerId?: string;
  connectorId?: string;
  fromScan?: boolean;
};

const ChargingSummaryScreen = ({
  chargerId,
  connectorId,
  fromScan,
}: ChargingSummaryScreenProps) => {
  const summary = useChargingSummary({ chargerId, connectorId });
  const { charger, vehicle } = summary;
  // A scanned code can name a charger the server doesn't know (#30), so give the scanner back.
  const exit = fromScan
    ? {
        label: CHARGING_COPY.scanAgain,
        icon: ScanLine,
        go: () => router.replace(CHARGING_HREF.scan),
      }
    : { label: CHARGING_COPY.backToMap, icon: MapPin, go: () => router.replace(CHARGING_HREF.map) };

  const addVehicle = () => {
    vehicle.closeSheet();
    router.push(CHARGING_HREF.addVehicle);
  };

  // The cards need the charger; until then, or after a failed load, the status shows instead.
  const ready = charger && !summary.missing && !summary.failed ? charger : null;

  return (
    <AppScreen
      scroll
      refreshing={summary.refreshing}
      onRefresh={summary.missing ? undefined : summary.refresh}
      header={<SetupHeader onHelp={summary.help} />}
      contentStyle={styles.content}
      footer={
        charger ? (
          <StartFooter
            balancePaise={summary.balancePaise}
            totalPaise={summary.estimate.totalPaise}
            enabled={summary.canStart}
            onStart={summary.start}
            onAddMoney={summary.addMoney}
          />
        ) : null
      }
    >
      {ready ? (
        <>
          <Animated.View entering={riseIn(1)}>
            <ChargerCard charger={ready} startable={summary.startable} />
          </Animated.View>
          <Animated.View entering={riseIn(2)}>
            <VehicleRow
              vehicle={vehicle.vehicle}
              loading={vehicle.loading}
              onPress={vehicle.vehicles.length ? vehicle.openSheet : addVehicle}
            />
          </Animated.View>
          <Animated.View entering={riseIn(3)}>
            <ChargeInputCard
              mode={summary.mode}
              modes={summary.modes}
              onMode={summary.setMode}
              inputs={summary.inputs}
              estimate={summary.estimate}
              gstPercent={ready.gstPercent}
              batteryEnabled={!!vehicle.vehicle?.capacityKwh}
              minError={
                summary.tooLittle ? CHARGING_COPY.minimum(formatPaise(summary.minPaise)) : null
              }
              onAmount={summary.setAmount}
              onEnergy={summary.setEnergy}
              onStep={summary.step}
              onBattery={summary.setBattery}
              onPickTarget={summary.pickTarget}
            />
          </Animated.View>
          <Animated.View entering={riseIn(4)}>
            <EstimateCard
              estimate={summary.estimate}
              gstPercent={ready.gstPercent}
              range={summary.mode === 'battery' ? summary.inputs.battery : null}
              powerKw={ready.capacityKw}
            />
          </Animated.View>
        </>
      ) : (
        <SetupStatus
          missing={summary.missing}
          failed={summary.failed}
          notFound={summary.notFound}
          fromScan={!!fromScan}
          errorMessage={summary.errorMessage}
          onRetry={summary.retry}
          exit={exit}
        />
      )}

      <VehicleSheet
        open={vehicle.sheetOpen}
        vehicles={vehicle.vehicles}
        selectedId={vehicle.vehicle?.id ?? null}
        onPick={vehicle.pick}
        onAdd={addVehicle}
        onClose={vehicle.closeSheet}
      />
      <InsufficientBalanceSheet
        open={summary.shortfallOpen}
        balancePaise={summary.balancePaise}
        totalPaise={summary.estimate.totalPaise}
        shortfallPaise={summary.shortfallPaise}
        topUpPaise={summary.topUpPaise}
        onTopUp={summary.topUp}
        onClose={summary.closeShortfall}
      />
      <PreparingSheet
        phase={summary.preparing.phase}
        chargerLine={summary.preparing.chargerLine}
        chargerId={summary.preparing.chargerId}
        error={summary.preparing.error}
        secondsLeft={summary.preparing.secondsLeft}
        onRetry={summary.preparing.retry}
        onKeepWaiting={summary.preparing.keepWaiting}
        onClose={summary.preparing.close}
      />
    </AppScreen>
  );
};

export default ChargingSummaryScreen;

const styles = StyleSheet.create({
  content: { gap: space[3], paddingTop: space[1] },
});
