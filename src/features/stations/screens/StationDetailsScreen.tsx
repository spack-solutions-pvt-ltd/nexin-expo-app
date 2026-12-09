import { useState } from 'react';
import {
  RefreshControl,
  StyleSheet,
  useWindowDimensions,
  View,
  type LayoutChangeEvent,
} from 'react-native';

import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppErrorState } from '@/shared/components';

import DetailsLoading from '../components/DetailsLoading';
import DetailsTabContent from '../components/DetailsTabContent';
import DetailsTabs from '../components/DetailsTabs';
import DetailsTopBar, { topBarSpace } from '../components/DetailsTopBar';
import MapsChooserSheet from '../components/MapsChooserSheet';
import StationHero from '../components/StationHero';
import StationSummary from '../components/StationSummary';

import { layout, radius, space, useTheme } from '@/shared/theme';

import { getErrorMessage } from '@/core/api';
import { riseIn } from '@/shared/utils/motion';

import { DETAILS_COPY, type DetailsTab } from '../constants/stations.constants';
import { useFocusedStatusBar } from '../hooks/useFocusedStatusBar';
import { useHeaderReveal } from '../hooks/useHeaderReveal';
import { useHeroImages } from '../hooks/useHeroImages';
import { useHeroParallax } from '../hooks/useHeroParallax';
import { useStationDetails } from '../hooks/useStationDetails';
import { useStickyTabs } from '../hooks/useStickyTabs';
import { pinColorKey, STATUS_LABEL } from '../utils/status';

type StationDetailsScreenProps = {
  stationId: string;
};

const HERO_RATIO = 0.32;
const NOT_MEASURED = Number.MAX_SAFE_INTEGER;

const StationDetailsScreen = ({ stationId }: StationDetailsScreenProps) => {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { width, height: screenHeight } = useWindowDimensions();
  const details = useStationDetails(stationId);
  const { station } = details;
  const heroHeight = Math.round(screenHeight * HERO_RATIO);
  const top = topBarSpace(insets.top);
  const [tabsY, setTabsY] = useState<number | null>(null);
  const stickAt = tabsY === null ? NOT_MEASURED : tabsY - top;
  const header = useHeaderReveal(heroHeight - top + space[12], space[10]);
  const heroStyle = useHeroParallax(header.scrollY, heroHeight);
  const { tab, selectTab, scrollRef, pinnedStyle } = useStickyTabs<DetailsTab>(
    'chargers',
    header.scrollY,
    stickAt,
  );
  const hero = useHeroImages(station?.imageUrls ?? []);
  const overPhoto = hero.images.length > 0 && !header.revealed;
  useFocusedStatusBar(overPhoto);

  const onTabsLayout = (event: LayoutChangeEvent) => {
    const { y } = event.nativeEvent.layout;
    if (y !== tabsY) setTabsY(y);
  };

  const topBar = (
    <DetailsTopBar
      title={station?.name ?? null}
      subtitle={
        station
          ? [station.rawStatus || STATUS_LABEL[station.status], station.address]
              .filter(Boolean)
              .join(' · ')
          : null
      }
      statusColor={station ? t.colors.connector[pinColorKey(station.status)] : undefined}
      isFavourite={details.isFavourite}
      barStyle={station ? header.barStyle : undefined}
      titleStyle={header.titleStyle}
      onBack={details.goBack}
      onShare={station ? details.share : null}
      onToggleFavourite={station ? details.toggleFavourite : null}
    />
  );

  if (details.loading) {
    return (
      <View style={[styles.screen, { backgroundColor: t.colors.bg }]}>
        <DetailsLoading heroHeight={heroHeight} />
        {topBar}
      </View>
    );
  }

  if (!station) {
    return (
      <View style={[styles.screen, styles.center, { backgroundColor: t.colors.bg }]}>
        <AppErrorState
          title={DETAILS_COPY.loadError}
          message={getErrorMessage(details.error)}
          onRetry={details.retry}
          retryLabel={DETAILS_COPY.retry}
        />
        {topBar}
      </View>
    );
  }

  const tabsWrap = [styles.tabs, { backgroundColor: t.colors.bg }];

  const tabsBar = (
    <DetailsTabs tab={tab} chargerCount={details.chargers.length} onChange={selectTab} />
  );

  return (
    <View style={[styles.screen, { backgroundColor: t.colors.bg }]}>
      <Animated.ScrollView
        testID="screen-scroll"
        ref={scrollRef}
        onScroll={header.onScroll}
        scrollEventThrottle={16}
        contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, space[4]) }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={details.refreshing}
            onRefresh={details.refresh}
            tintColor={t.colors.accentText}
            colors={[t.colors.accentText]}
            progressBackgroundColor={t.colors.surfaceRaised}
            progressViewOffset={top}
          />
        }
      >
        <Animated.View style={heroStyle}>
          <StationHero
            station={station}
            images={hero.images}
            page={hero.page}
            width={width}
            height={heroHeight}
            onPageChange={hero.setPage}
            onImageError={hero.onError}
            overlap={radius.sheet}
          />
        </Animated.View>

        <View style={[styles.sheet, { backgroundColor: t.colors.bg }]}>
          <StationSummary
            station={station}
            distance={details.distance}
            eta={details.eta}
            onDirections={details.openDirections}
          />
        </View>

        <View onLayout={onTabsLayout} style={tabsWrap}>
          {tabsBar}
        </View>

        <View
          style={[styles.content, { minHeight: screenHeight - top, backgroundColor: t.colors.bg }]}
        >
          <Animated.View key={tab} entering={riseIn(0)} style={styles.tabContent}>
            <DetailsTabContent
              tab={tab}
              station={station}
              chargers={details.chargers}
              partial={details.partial}
              partialError={details.partialError}
              distance={details.distance}
              eta={details.eta}
              onRetry={details.retry}
              onConnectorPress={details.openConnector}
              onCopyChargerId={details.copyChargerId}
              onCopyAddress={details.copyAddress}
              onCall={details.call}
              onDirections={details.openDirections}
            />
          </Animated.View>
        </View>
      </Animated.ScrollView>

      {/* Screen readers use the tabs in the page; this copy is only the visual pin. */}
      <Animated.View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[styles.pinned, tabsWrap, { top }, pinnedStyle]}
      >
        {tabsBar}
      </Animated.View>

      {topBar}

      <MapsChooserSheet
        open={details.directions.chooserOpen}
        onClose={details.directions.close}
        onApple={details.directions.openApple}
        onGoogle={details.directions.openGoogle}
      />
    </View>
  );
};

export default StationDetailsScreen;

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  pinned: {
    position: 'absolute',
    left: 0,
    right: 0,
  },
  // Overlaps the hero's rounded bottom so the photo tucks under the sheet.
  sheet: {
    marginTop: -radius.sheet,
    paddingHorizontal: layout.screenPadding,
    paddingTop: space[5],
    paddingBottom: space[1],
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
  },
  tabs: { paddingHorizontal: layout.screenPadding, paddingVertical: space[2] },
  content: { paddingHorizontal: layout.screenPadding, paddingTop: space[2] },
  tabContent: { gap: space[2] },
});
