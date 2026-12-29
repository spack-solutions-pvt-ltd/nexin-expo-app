import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import BottomSheet, {
  BottomSheetFlatList,
  useBottomSheetSpringConfigs,
  type BottomSheetBackgroundProps,
} from '@gorhom/bottom-sheet';
import {
  ArrowUpRight,
  FilterX,
  LocateFixed,
  MapPinOff,
  SlidersHorizontal,
} from 'lucide-react-native';
import { ScrollView } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  cancelAnimation,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaFrame } from 'react-native-safe-area-context';

import { AppChip, AppEmptyState, AppFade, AppPressable, AppText } from '@/shared/components';

import StationListCard from './StationListCard';

import { icon, layout, radius, space, useTheme } from '@/shared/theme';

import { LIST_COPY, MAP_COPY } from '../constants/stations.constants';
import { useNearbyFilter } from '../hooks/useNearbyFilter';
import type { NearbyStation } from '../types/stations.types';
import type { NearbyFilter } from '../utils/nearby';

type NearbySheetProps = {
  stations: NearbyStation[];
  loading: boolean;
  locationOff: boolean;
  hasFilters: boolean;
  // Snaps back to the header, e.g. when a pin is picked on the map.
  collapsed: boolean;
  topInset: number;
  // The tab bar floats over the sheet's bottom, so the two read as one panel.
  tabBarHeight: number;
  onExpand: () => void;
  onPressStation: (stationId: string) => void;
  onDirections: (station: NearbyStation) => void;
  onViewAll: () => void;
  onEnableLocation: () => void;
  onClearFilters: () => void;
  // 0 at the peek, 1 when opened; the map fades its controls with it.
  animatedIndex?: SharedValue<number>;
};

const LINE = 2;
const LINE_MS = 1100;
const BUTTON = 40;

// Handle, heading row and refresh line.
export const NEARBY_SHEET_PEEK = space[12] + space[8];

// How far the sheet opens (0 = peek, 1 = half) before the cards are fully shown.
const CARDS_IN = 0.4;

const CHIPS: { key: keyof NearbyFilter; label: string }[] = [
  { key: 'available', label: MAP_COPY.chipAvailable },
  { key: 'ac', label: MAP_COPY.chipAc },
  { key: 'dc', label: MAP_COPY.chipDc },
];

// Solid: a blur over the live map redraws on every frame while panning.
const SheetBackground = ({ style }: BottomSheetBackgroundProps) => {
  const t = useTheme();
  return (
    <View
      style={[
        style,
        styles.background,
        { borderColor: t.colors.border, backgroundColor: t.colors.sheet },
      ]}
    />
  );
};

// Sweeps under the header while refreshing, so nothing moves.
const RefreshLine = ({ active }: { active: boolean }) => {
  const t = useTheme();
  const reduceMotion = useReducedMotion();
  const sweep = useSharedValue(0);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    if (!active || reduceMotion) {
      cancelAnimation(sweep);
      sweep.set(0);
      return;
    }
    sweep.set(
      withRepeat(withTiming(1, { duration: LINE_MS, easing: Easing.inOut(Easing.quad) }), -1),
    );
    return () => cancelAnimation(sweep);
  }, [active, reduceMotion, sweep]);

  const bar = useAnimatedStyle(() => ({
    transform: [{ translateX: -width * 0.3 + sweep.get() * width * 1.3 }],
  }));

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      onLayout={event => setWidth(event.nativeEvent.layout.width)}
      style={[styles.line, { opacity: active ? 1 : 0 }]}
    >
      <Animated.View
        style={[styles.sweep, bar, { width: width * 0.3, backgroundColor: t.colors.accent }]}
      />
    </View>
  );
};

const NearbySheet = ({
  stations,
  loading,
  locationOff,
  hasFilters,
  collapsed,
  topInset,
  tabBarHeight,
  onExpand,
  onPressStation,
  onDirections,
  onViewAll,
  onEnableLocation,
  onClearFilters,
  animatedIndex,
}: NearbySheetProps) => {
  const t = useTheme();
  const ref = useRef<BottomSheet>(null);
  const HeaderIcon = locationOff ? LocateFixed : ArrowUpRight;
  const chips = useNearbyFilter(stations);
  const waiting = loading && !stations.length;
  const animationConfigs = useBottomSheetSpringConfigs(t.motion.sheetSpring);
  const { height } = useSafeAreaFrame();
  // Half of the space above the tab bar, so a tall bar never swallows this stop.
  const half = tabBarHeight + (height - topInset - tabBarHeight) / 2;
  const [open, setOpen] = useState(false);
  const ownIndex = useSharedValue(0);
  const index = animatedIndex ?? ownIndex;

  // At the peek only the heading shows; the chips and cards appear as the sheet opens.
  const cards = useAnimatedStyle(() => ({
    opacity: interpolate(index.get(), [0, CARDS_IN], [0, 1], 'clamp'),
  }));

  const onChange = (next: number) => {
    setOpen(next > 0);
    if (next > 0) onExpand();
  };

  useEffect(() => {
    if (collapsed) ref.current?.snapToIndex(0);
  }, [collapsed]);

  const empty = () => {
    // The heading and the sweeping line say it's loading; no placeholder cards.
    if (loading) return undefined;
    if (locationOff) {
      return (
        <AppEmptyState
          icon={MapPinOff}
          title={LIST_COPY.locationOffTitle}
          description={LIST_COPY.locationOffBody}
        />
      );
    }
    if (chips.active) {
      return (
        <AppEmptyState
          icon={SlidersHorizontal}
          title={MAP_COPY.noMatch}
          actionLabel={MAP_COPY.clearChips}
          actionIcon={FilterX}
          onAction={chips.clear}
        />
      );
    }
    return (
      <AppEmptyState
        icon={MapPinOff}
        title={MAP_COPY.emptyTitle}
        description={hasFilters ? MAP_COPY.emptyFiltered : undefined}
        actionLabel={hasFilters ? MAP_COPY.clearFilters : undefined}
        actionIcon={FilterX}
        onAction={hasFilters ? onClearFilters : undefined}
      />
    );
  };

  return (
    <>
      <BottomSheet
        ref={ref}
        index={0}
        // Full goes up to the search bar, via topInset.
        snapPoints={[NEARBY_SHEET_PEEK + tabBarHeight, half, '100%']}
        enableDynamicSizing={false}
        animationConfigs={animationConfigs}
        animatedIndex={index}
        enableOverDrag={false}
        topInset={topInset}
        onChange={onChange}
        backgroundComponent={SheetBackground}
        handleIndicatorStyle={[styles.handle, { backgroundColor: t.colors.borderStrong }]}
      >
        <View style={styles.header}>
          <View style={[styles.row, styles.headingRow]}>
            <AppText
              variant="headline"
              accessibilityRole="header"
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.75}
              style={styles.grow}
            >
              {waiting ? MAP_COPY.nearbyLoading : MAP_COPY.nearbyHeading}
            </AppText>
            <AppPressable
              onPress={locationOff ? onEnableLocation : onViewAll}
              feedback="scale"
              accessibilityRole={locationOff ? 'button' : 'link'}
              accessibilityLabel={locationOff ? LIST_COPY.enableLocation : MAP_COPY.viewAll}
              style={[
                styles.button,
                locationOff ? styles.pill : styles.round,
                {
                  borderColor: t.colors.borderStrong,
                  backgroundColor: t.colors.surfaceRaised,
                },
              ]}
            >
              {locationOff ? (
                <AppText variant="subhead" style={{ fontFamily: t.type.headline.fontFamily }}>
                  {LIST_COPY.enableLocation}
                </AppText>
              ) : null}
              <HeaderIcon
                color={t.colors.textPrimary}
                size={icon.control}
                strokeWidth={icon.stroke}
              />
            </AppPressable>
          </View>
          <RefreshLine active={loading} />
        </View>

        {/* Invisible at the peek, so nothing here may be tapped through the gap by the tab bar. */}
        <Animated.View
          testID="nearby-cards"
          pointerEvents={open ? 'auto' : 'none'}
          style={[styles.grow, cards]}
        >
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.chipRow}
            contentContainerStyle={styles.chips}
          >
            {CHIPS.map(chip => (
              <AppChip
                key={chip.key}
                label={chip.label}
                selected={chips.filter[chip.key]}
                onPress={() => chips.toggle(chip.key)}
              />
            ))}
          </ScrollView>

          <BottomSheetFlatList
            testID="nearby-list"
            data={chips.shown}
            keyExtractor={(station: NearbyStation) => station.id}
            renderItem={({ item }: { item: NearbyStation }) => (
              <StationListCard
                station={item}
                compact
                onPress={onPressStation}
                onDirections={onDirections}
              />
            )}
            ListEmptyComponent={empty()}
            showsVerticalScrollIndicator={false}
            // A short list: render it all at once, nothing mounts mid-scroll.
            initialNumToRender={10}
            windowSize={5}
            contentContainerStyle={[styles.list, { paddingBottom: tabBarHeight + space[4] }]}
          />
        </Animated.View>
      </BottomSheet>

      {/* Cards fade out under the tab bar; in the sheet colour, so the bar sits on one panel. */}
      <View pointerEvents="none" style={[styles.underBar, { height: tabBarHeight }]}>
        <AppFade id="nearby-under-bar" color={t.colors.sheet} from={1} to={0} />
      </View>
    </>
  );
};

export default NearbySheet;

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  grow: {
    flex: 1,
  },
  // Square, borderless bottom: it runs under the tab bar to the screen edge.
  background: {
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    borderTopWidth: layout.hairline,
  },
  underBar: { position: 'absolute', left: 0, right: 0, bottom: 0, overflow: 'hidden' },
  line: { overflow: 'hidden', height: LINE, marginHorizontal: layout.screenPadding },
  sweep: { position: 'absolute', top: 0, left: 0, height: LINE, borderRadius: radius.pill },
  handle: { width: space[8] + space[1], height: space[1] + 1 },
  header: { gap: space[3], paddingBottom: space[3] },
  headingRow: { gap: space[3], paddingHorizontal: layout.screenPadding },
  // Stays its own height; the list takes the rest.
  chipRow: { flexGrow: 0 },
  chips: { gap: space[2], paddingBottom: space[3], paddingHorizontal: layout.screenPadding },
  list: {
    gap: space[2] + space.half,
    paddingTop: space[1],
    paddingHorizontal: layout.screenPadding,
  },
  round: { width: BUTTON },
  pill: { flexDirection: 'row', gap: space[1] + space.half, paddingHorizontal: space[3] },
  button: {
    height: BUTTON,
    borderRadius: radius.pill,
    borderWidth: layout.hairline,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
