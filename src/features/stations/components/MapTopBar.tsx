import { StyleSheet, View } from 'react-native';

import { Info, Search, SlidersHorizontal } from 'lucide-react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppBadge, AppGlass, AppPressable, AppText } from '@/shared/components';

import { layout, radius, space, useTheme } from '@/shared/theme';

import { dropIn } from '@/shared/utils/motion';

import { MAP_COPY, STATUS_INFO_COPY } from '../constants/stations.constants';

type MapTopBarProps = {
  activeFilterCount: number;
  onSearch: () => void;
  onFilters: () => void;
  onInfo: () => void;
};

export const MAP_TOP_BAR_HEIGHT = space[12] + space[2];
// Same distance from top, bottom and edge of the capsule.
const INSET = (MAP_TOP_BAR_HEIGHT - layout.minTouch) / 2;

const MapTopBar = ({ activeFilterCount, onSearch, onFilters, onInfo }: MapTopBarProps) => {
  const t = useTheme();
  const insets = useSafeAreaInsets();

  const filtersLabel = activeFilterCount
    ? `${MAP_COPY.filters}, ${activeFilterCount} active`
    : MAP_COPY.filters;

  return (
    <Animated.View
      entering={dropIn()}
      pointerEvents="box-none"
      style={[styles.wrap, { top: insets.top + space[2] }]}
    >
      <AppGlass radius={radius.pill} style={styles.capsule}>
        <AppPressable
          onPress={onSearch}
          feedback="opacity"
          accessibilityRole="search"
          accessibilityLabel={MAP_COPY.searchPlaceholder}
          style={styles.search}
        >
          <Search
            color={t.colors.textSecondary}
            size={t.icon.control}
            strokeWidth={t.icon.stroke}
          />
          <AppText variant="callout" tone="tertiary" numberOfLines={1}>
            {MAP_COPY.searchPlaceholder}
          </AppText>
        </AppPressable>

        <View style={[styles.divider, { backgroundColor: t.colors.borderStrong }]} />

        <AppPressable
          onPress={onInfo}
          haptic="light"
          accessibilityRole="button"
          accessibilityLabel={STATUS_INFO_COPY.open}
          style={styles.filter}
        >
          <Info color={t.colors.textPrimary} size={t.icon.control} strokeWidth={t.icon.stroke} />
        </AppPressable>

        <AppPressable
          onPress={onFilters}
          haptic="light"
          accessibilityRole="button"
          accessibilityLabel={filtersLabel}
          style={[
            styles.filter,
            {
              backgroundColor: activeFilterCount ? t.colors.accentSoft : 'transparent',
            },
          ]}
        >
          <SlidersHorizontal
            color={activeFilterCount ? t.colors.accentText : t.colors.textPrimary}
            size={t.icon.control}
            strokeWidth={t.icon.stroke}
          />
          {activeFilterCount ? (
            <Animated.View
              key={activeFilterCount}
              entering={ZoomIn.springify()}
              style={styles.badge}
            >
              <AppBadge label={activeFilterCount} />
            </Animated.View>
          ) : null}
        </AppPressable>
      </AppGlass>
    </Animated.View>
  );
};

export default MapTopBar;

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    paddingHorizontal: space[4],
  },
  capsule: {
    flexDirection: 'row',
    alignItems: 'center',
    height: MAP_TOP_BAR_HEIGHT,
    paddingRight: INSET,
  },
  search: {
    flex: 1,
    height: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
    paddingLeft: space[5],
  },
  divider: {
    width: StyleSheet.hairlineWidth,
    height: space[6],
    marginHorizontal: INSET,
  },
  filter: {
    width: layout.minTouch,
    height: layout.minTouch,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: -space[1],
    right: -space[1],
  },
});
