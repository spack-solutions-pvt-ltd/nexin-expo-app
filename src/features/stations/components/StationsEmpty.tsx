import { LocateFixed, MapPinOff, PlugZap, SearchX, X } from 'lucide-react-native';

import { AppEmptyState, AppErrorState } from '@/shared/components';

import StationSkeletons from './StationSkeletons';

import { getErrorMessage } from '@/core/api';

import { LIST_COPY } from '../constants/stations.constants';
import type { StationListState } from '../hooks/useStationList';

type StationsEmptyProps = {
  state: StationListState;
  error: unknown;
  searching: boolean;
  onEnableLocation: () => void;
  onRetry: () => void;
  onClearSearch: () => void;
};

const SKELETON_COUNT = 3;

// What the list shows with no stations in it: loading, location off, failed, no search
// results, or nothing nearby.
const StationsEmpty = ({
  state,
  error,
  searching,
  onEnableLocation,
  onRetry,
  onClearSearch,
}: StationsEmptyProps) => {
  if (state === 'loading') return <StationSkeletons count={SKELETON_COUNT} />;

  if (state === 'location-off') {
    return (
      <AppEmptyState
        icon={MapPinOff}
        title={LIST_COPY.locationOffTitle}
        description={LIST_COPY.locationOffBody}
        actionLabel={LIST_COPY.enableLocation}
        actionIcon={LocateFixed}
        onAction={onEnableLocation}
      />
    );
  }

  if (state === 'error') {
    return (
      <AppErrorState
        title={LIST_COPY.loadError}
        message={getErrorMessage(error)}
        onRetry={onRetry}
        retryLabel={LIST_COPY.retry}
      />
    );
  }

  if (searching) {
    return (
      <AppEmptyState
        icon={SearchX}
        title={LIST_COPY.noResults}
        description={LIST_COPY.noResultsBody}
        actionLabel={LIST_COPY.clearSearchAction}
        actionIcon={X}
        onAction={onClearSearch}
      />
    );
  }

  return (
    <AppEmptyState icon={PlugZap} title={LIST_COPY.emptyTitle} description={LIST_COPY.emptyBody} />
  );
};

export default StationsEmpty;
