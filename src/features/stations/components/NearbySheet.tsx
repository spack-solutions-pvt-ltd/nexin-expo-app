import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import BottomSheet, {
  BottomSheetFlatList,
  useBottomSheetSpringConfigs,
  type BottomSheetBackgroundProps,
} from '@gorhom/bottom-sheet';
import { ArrowUpRight, FilterX, MapPinOff, SlidersHorizontal } from 'lucide-react-native';
import { ScrollView } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { AppChip, AppEmptyState, AppPressable, AppText } from '@/shared/components';

import StationListCard from './StationListCard';

import { icon, layout, radius, space, useTheme } from '@/shared/theme';

import { MAP_COPY } from '../constants/stations.constants';
import { useNearbyFilter } from '../hooks/useNearbyFilter';
import type { NearbyStation } from '../types/stations.types';
import type { NearbyFilter } from '../utils/nearby';

type NearbySheetProps = {
  stations: NearbyStation[];
  loading: boolean;
  hasFilters: boolean;
  // Snaps back to the header, e.g. when a pin is picked on the map.
  collapsed: boolean;
  topInset: number;
  bottomInset: number;
  onExpand: () => void;
  onPressStation: (stationId: string) => void;
  onDirections: (station: NearbyStation) => void;
  onViewAll: () => void;
  onClearFilters: () => void;
  // 0 at the peek, 1 when opened: the map fades its floating controls with it.
  animatedIndex?: SharedValue<number>;
};

const LINE = 2;
const LINE_MS = 1100;
const BUTTON = 40;

export const NEARBY_SHEET_PEEK = space[12] * 2 + space[8];

const CHIPS: { key: keyof NearbyFilter; label: string }[] = [
  { key: 'available', label: MAP_COPY.chipAvailable },
  { key: 'ac', label: MAP_COPY.chipAc },
  { key: 'dc', label: MAP_COPY.chipDc },
];

// Solid on both platforms: a blur over the live map redraws on every frame while panning.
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

// A thin line that sweeps under the header while the list refreshes, so nothing moves.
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

  // A third of the track, sweeping from off the left edge to off the right one.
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
  hasFilters,
  collapsed,
  topInset,
  bottomInset,
  onExpand,
  onPressStation,
  onDirections,
  onViewAll,
  onClearFilters,
  animatedIndex,
}: NearbySheetProps) => {
  const t = useTheme();
  const ref = useRef<BottomSheet>(null);
  const chips = useNearbyFilter(stations);
  const waiting = loading && !stations.length;
  const animationConfigs = useBottomSheetSpringConfigs(t.motion.sheetSpring);

  useEffect(() => {
    if (collapsed) ref.current?.snapToIndex(0);
  }, [collapsed]);

  const empty = () => {
    // Minimal: the heading and the sweeping line say it's loading; no placeholder cards.
    if (loading) return undefined;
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
    <BottomSheet
      ref={ref}
      index={0}
      // Peek, half (map and list together) and full (up to the search bar, via topInset).
      snapPoints={[NEARBY_SHEET_PEEK, '50%', '100%']}
      enableDynamicSizing={false}
      animationConfigs={animationConfigs}
      animatedIndex={animatedIndex}
      enableOverDrag={false}
      topInset={topInset}
      bottomInset={bottomInset}
      onChange={index => index > 0 && onExpand()}
      backgroundComponent={SheetBackground}
      handleIndicatorStyle={[styles.handle, { backgroundColor: t.colors.borderStrong }]}
    >
      <View style={styles.header}>
        <View style={[styles.row, styles.headingRow]}>
          <AppText
            variant="headline"
            accessibilityRole="header"
            numberOfLines={1}
            style={styles.grow}
          >
            {waiting ? MAP_COPY.nearbyLoading : MAP_COPY.nearbyHeading(chips.shown.length)}
          </AppText>
          <AppPressable
            onPress={onViewAll}
            feedback="scale"
            accessibilityRole="link"
            accessibilityLabel={MAP_COPY.viewAll}
            style={[
              styles.button,
              {
                borderColor: t.colors.borderStrong,
                backgroundColor: t.colors.surfaceRaised,
              },
            ]}
          >
            <ArrowUpRight
              color={t.colors.textPrimary}
              size={icon.control}
              strokeWidth={icon.stroke}
            />
          </AppPressable>
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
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
        <RefreshLine active={loading} />
      </View>

      <BottomSheetFlatList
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
        // A short list: render it all at once, nothing mounts or fades in mid-scroll.
        initialNumToRender={10}
        windowSize={5}
        contentContainerStyle={styles.list}
      />
    </BottomSheet>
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
  background: { borderRadius: radius.sheet, borderWidth: layout.hairline },
  line: { overflow: 'hidden', height: LINE, marginHorizontal: layout.screenPadding },
  sweep: { position: 'absolute', top: 0, left: 0, height: LINE, borderRadius: radius.pill },
  handle: { width: space[8] + space[1], height: space[1] + 1 },
  header: { gap: space[3], paddingBottom: space[3] },
  headingRow: { gap: space[3], paddingHorizontal: layout.screenPadding },
  chips: { gap: space[2], paddingHorizontal: layout.screenPadding },
  list: {
    gap: space[2] + space.half,
    paddingTop: space[1],
    paddingHorizontal: layout.screenPadding,
    // The sheet already ends above the tab bar (bottomInset), so only breathing room here.
    paddingBottom: space[4],
  },
  button: {
    width: BUTTON,
    height: BUTTON,
    borderRadius: radius.pill,
    borderWidth: layout.hairline,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
