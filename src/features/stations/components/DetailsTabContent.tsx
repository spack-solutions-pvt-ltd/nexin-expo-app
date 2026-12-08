import { StyleSheet, View } from 'react-native';

import { PlugZap } from 'lucide-react-native';

import { AppEmptyState, AppErrorState, AppSkeleton, AppText } from '@/shared/components';

import ChargerGroup from './ChargerGroup';
import StationInfo from './StationInfo';

import { radius, space } from '@/shared/theme';

import { getErrorMessage } from '@/core/api';

import { DETAILS_COPY, type DetailsTab } from '../constants/stations.constants';
import type { Charger, Connector, StationDetails } from '../types/stations.types';
import { freeConnectors } from '../utils/connector';

type DetailsTabContentProps = {
  tab: DetailsTab;
  station: StationDetails;
  chargers: Charger[];
  // Only the cached list card so far: the full details are still loading or failed.
  partial: boolean;
  partialError: unknown;
  distance: number | null;
  eta: string | null;
  onRetry: () => void;
  onConnectorPress: (charger: Charger, connector: Connector) => void;
  onCopyChargerId: (charger: Charger) => void;
  onCopyAddress: () => void;
  onCall: () => void;
  onDirections: () => void;
};

const DetailsTabContent = ({
  tab,
  station,
  chargers,
  partial,
  partialError,
  distance,
  eta,
  onRetry,
  onConnectorPress,
  onCopyChargerId,
  onCopyAddress,
  onCall,
  onDirections,
}: DetailsTabContentProps) => {
  if (partialError) {
    return (
      <AppErrorState
        title={DETAILS_COPY.loadError}
        message={getErrorMessage(partialError)}
        onRetry={onRetry}
        retryLabel={DETAILS_COPY.retry}
      />
    );
  }

  if (partial) {
    return (
      <View testID="station-details-partial" style={styles.gap}>
        <AppSkeleton height={space[12] * 3} radius={radius.sheet} />
        <AppSkeleton height={space[12] * 3} radius={radius.sheet} />
      </View>
    );
  }

  if (tab === 'info') {
    return (
      <StationInfo
        station={station}
        distance={distance}
        eta={eta}
        onCopyAddress={onCopyAddress}
        onCall={onCall}
        onDirections={onDirections}
      />
    );
  }

  if (!chargers.length) {
    return (
      <AppEmptyState
        icon={PlugZap}
        title={DETAILS_COPY.noChargers}
        description={DETAILS_COPY.noChargersBody}
      />
    );
  }

  return (
    <>
      {chargers.some(charger => freeConnectors(charger) > 0) ? (
        <AppText variant="caption" tone="secondary" style={styles.tip}>
          {DETAILS_COPY.tip}
        </AppText>
      ) : null}
      {chargers.map((charger, index) => (
        <ChargerGroup
          key={charger.id}
          charger={charger}
          index={index}
          onConnectorPress={onConnectorPress}
          onCopyId={onCopyChargerId}
        />
      ))}
    </>
  );
};

export default DetailsTabContent;

const styles = StyleSheet.create({
  gap: { gap: space[2] },
  tip: { paddingHorizontal: space[1] },
});
