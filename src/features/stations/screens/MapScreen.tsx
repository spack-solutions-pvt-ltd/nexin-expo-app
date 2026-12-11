import { useContext, type ComponentType } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { BottomTabBarHeightContext } from 'expo-router/tabs';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppButton, AppGlass, AppText } from '@/shared/components';

import FiltersSheet from '../components/FiltersSheet';
import MapLoadingBar from '../components/MapLoadingBar';
import MapLocateButton from '../components/MapLocateButton';
import MapTopBar, { MAP_TOP_BAR_HEIGHT } from '../components/MapTopBar';
import MapUnavailable from '../components/MapUnavailable';
import NearbySheet, { NEARBY_SHEET_PEEK } from '../components/NearbySheet';
import StationCard from '../components/StationCard';
import type { StationMapProps } from '../components/StationMap';
import StationPeekCard from '../components/StationPeekCard';
import StatusInfoSheet from '../components/StatusInfoSheet';

import { radius, space, useTheme } from '@/shared/theme';

import { mapsSupport } from '@/core/maps';
import { riseIn } from '@/shared/utils/motion';

import { MAP_COPY } from '../constants/stations.constants';
import { useMapScreen } from '../hooks/useMapScreen';
import { useStatusInfoSheet } from '../hooks/useStatusInfoSheet';

// Loaded only when the native module exists, so an old build doesn't crash.
const StationMap: ComponentType<StationMapProps> | null =
  mapsSupport === 'ready'
    ? // eslint-disable-next-line @typescript-eslint/no-require-imports
      (require('../components/StationMap') as typeof import('../components/StationMap')).default
    : null;

const MapScreen = () => {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const tabBarHeight = useContext(BottomTabBarHeightContext) ?? insets.bottom;
  const { width } = useWindowDimensions();
  const { mapRef, ...map } = useMapScreen();
  const statusInfo = useStatusInfoSheet();
  const top = insets.top + MAP_TOP_BAR_HEIGHT + space[2];
  const peek = NEARBY_SHEET_PEEK;

  const mapPadding = { top, right: 0, bottom: tabBarHeight + peek, left: 0 };
  // The locate button and the picked station fade as the sheet opens.
  const sheetIndex = useSharedValue(0);
  const floating = useAnimatedStyle(() => {
    const open = Math.min(1, Math.max(0, sheetIndex.get()));
    return { opacity: 1 - open, transform: [{ translateY: open * 12 }] };
  });

  return (
    <View style={[styles.screen, { backgroundColor: t.colors.surfaceSunken }]}>
      {StationMap ? (
        <StationMap
          mapRef={mapRef}
          initialRegion={map.initialRegion}
          items={map.mapItems}
          selectedId={map.selectedId}
          showUserDot={map.showUserDot}
          padding={mapPadding}
          onMapReady={map.onMapReady}
          onMapTouch={map.onMapTouch}
          onRegionChangeComplete={map.onRegionChangeComplete}
          onMapPress={map.onMapPress}
          onPinPress={map.onPinPress}
          onClusterPress={map.onClusterPress}
        />
      ) : (
        <MapUnavailable reason={mapsSupport === 'ready' ? 'needs-rebuild' : mapsSupport} />
      )}

      <MapTopBar
        activeFilterCount={map.activeFilterCount}
        onSearch={map.openSearch}
        onFilters={map.openFilters}
        onInfo={statusInfo.show}
      />

      <Animated.View
        pointerEvents="box-none"
        style={[styles.bottom, floating, { bottom: tabBarHeight + peek }]}
      >
        <Animated.View
          entering={riseIn(2)}
          pointerEvents="box-none"
          style={[styles.fabs, styles.inset]}
        >
          <MapLocateButton locating={map.locating} onPress={map.onLocate} />
        </Animated.View>

        {map.failed ? (
          <View style={styles.inset}>
            <AppGlass radius={radius.card} style={[styles.row, styles.error]}>
              <AppText variant="subhead" style={styles.grow}>
                {MAP_COPY.loadErrorShort}
              </AppText>
              <AppButton
                label={MAP_COPY.retry}
                size="medium"
                variant="secondary"
                onPress={map.retry}
              />
            </AppGlass>
          </View>
        ) : null}

        {map.selectedStation ? (
          <Animated.View key={map.selectedStation.id} entering={riseIn(0)} style={styles.inset}>
            <StationCard
              station={map.selectedStation}
              selected
              width={width - space[4] * 2}
              onPress={map.openStation}
              onDirections={map.openDirections}
            />
          </Animated.View>
        ) : null}
        {map.peekPin ? (
          <View style={styles.inset}>
            <StationPeekCard key={map.peekPin.id} pin={map.peekPin} onPress={map.openStation} />
          </View>
        ) : null}
      </Animated.View>

      <NearbySheet
        stations={map.nearby}
        loading={map.loadingNearby}
        hasFilters={map.activeFilterCount > 0}
        collapsed={map.selectedId !== null}
        topInset={top}
        bottomInset={tabBarHeight}
        onExpand={map.clearSelection}
        onPressStation={map.openStation}
        onDirections={map.openDirections}
        onViewAll={map.openStationList}
        onClearFilters={map.onClearFilters}
        animatedIndex={sheetIndex}
      />

      {map.loadingLabel ? <MapLoadingBar label={map.loadingLabel} bottom={tabBarHeight} /> : null}

      <FiltersSheet
        open={map.filtersOpen}
        filters={map.filters}
        onApply={map.onApplyFilters}
        onClear={map.onClearFilters}
        onClose={map.closeFilters}
      />
      <StatusInfoSheet open={statusInfo.open} onClose={statusInfo.hide} />
    </View>
  );
};

export default MapScreen;

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  bottom: {
    position: 'absolute',
    left: 0,
    right: 0,
    gap: space[3],
    paddingBottom: space[3],
  },
  inset: { paddingHorizontal: space[4] },
  error: { gap: space[3], padding: space[3], paddingLeft: space[4] },
  fabs: {
    alignItems: 'flex-end',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  grow: {
    flex: 1,
  },
});
