import { useCallback, useContext, useRef, type ComponentRef } from 'react';
import {
  FlatList,
  RefreshControl,
  StyleSheet,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type TextInput,
} from 'react-native';

import { useFocusEffect } from 'expo-router';
import { BottomTabBarHeightContext } from 'expo-router/tabs';
import { Info } from 'lucide-react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppFade, AppIconButton, AppSearchBar, AppText } from '@/shared/components';

import StationListCard from '../components/StationListCard';
import StationsEmpty from '../components/StationsEmpty';
import StationsHeaderArt from '../components/StationsHeaderArt';
import StationSkeletons from '../components/StationSkeletons';
import StatusInfoSheet from '../components/StatusInfoSheet';

import { layout, space, useTheme } from '@/shared/theme';

import { dropIn, listRiseIn, riseIn } from '@/shared/utils/motion';
import { tabBarHidden } from '@/shared/utils/tabBar';

import { LIST_COPY, LOAD_MORE_THRESHOLD, STATUS_INFO_COPY } from '../constants/stations.constants';
import { useStationList } from '../hooks/useStationList';
import { useStatusInfoSheet } from '../hooks/useStatusInfoSheet';

// Ignore tiny moves so the bar doesn't flicker on a light touch.
const SCROLL_STEP = 12;

type StationsScreenProps = {
  focusSearch?: boolean;
};

const StationsScreen = ({ focusSearch = false }: StationsScreenProps) => {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const tabBarHeight = useContext(BottomTabBarHeightContext) ?? 0;
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const list = useStationList({ focusSearch, inputRef });
  const statusInfo = useStatusInfoSheet();
  const lastY = useRef(0);

  // Show the bar again when the user leaves this tab.
  useFocusEffect(
    useCallback(
      () => () => {
        tabBarHidden.value = false;
      },
      [],
    ),
  );

  const onScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const y = event.nativeEvent.contentOffset.y;
    if (y <= 0) {
      lastY.current = 0;
      tabBarHidden.value = false;
      return;
    }

    const delta = y - lastY.current;
    if (Math.abs(delta) < SCROLL_STEP) return;

    lastY.current = y;
    tabBarHidden.value = delta > 0;
  };

  return (
    <View style={[styles.screen, { backgroundColor: t.colors.bg }]}>
      <View style={[styles.top, { paddingTop: insets.top + space[2] }]}>
        <AppFade id="stations-wash" color={t.colors.accent} from={0.22} to={0} top />
        <View style={styles.header}>
          <Animated.View entering={riseIn(0)} style={[styles.grow, styles.titles]}>
            <AppText variant="title2" accessibilityRole="header">
              {LIST_COPY.title}
            </AppText>
            <AppText variant="caption" tone="secondary">
              {LIST_COPY.subtitle}
            </AppText>
          </Animated.View>
          <Animated.View entering={riseIn(1)}>
            <AppIconButton icon={Info} label={STATUS_INFO_COPY.open} onPress={statusInfo.show} />
          </Animated.View>
          <Animated.View entering={riseIn(2)}>
            <StationsHeaderArt size={space[12] + space[4]} />
          </Animated.View>
        </View>
        <Animated.View entering={dropIn(3)}>
          <AppSearchBar
            ref={inputRef}
            value={list.query}
            onChangeText={list.setQuery}
            onClear={list.clearSearch}
            placeholder={LIST_COPY.searchPlaceholder}
            clearLabel={LIST_COPY.clearSearch}
          />
        </Animated.View>
      </View>

      <FlatList
        testID="stations-list"
        data={list.state === 'ready' ? list.stations : []}
        keyExtractor={station => station.id}
        renderItem={({ item, index }) => (
          <Animated.View entering={listRiseIn(index)}>
            <StationListCard
              station={item}
              compact
              onPress={list.openStation}
              onDirections={list.openDirections}
            />
          </Animated.View>
        )}
        ListEmptyComponent={
          <StationsEmpty
            state={list.state}
            error={list.error}
            searching={!!list.search}
            onEnableLocation={() => void list.enableLocation()}
            onRetry={list.retry}
            onClearSearch={list.clearSearch}
          />
        }
        ListFooterComponent={list.loadingMore ? <StationSkeletons count={1} /> : undefined}
        onEndReached={() => void list.loadMore()}
        onEndReachedThreshold={LOAD_MORE_THRESHOLD}
        onScroll={onScroll}
        scrollEventThrottle={16}
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.list, { paddingBottom: tabBarHeight + space[4] }]}
        refreshControl={
          <RefreshControl
            refreshing={list.refreshing}
            onRefresh={() => void list.refresh()}
            tintColor={t.colors.accentText}
          />
        }
      />

      <StatusInfoSheet open={statusInfo.open} onClose={statusInfo.hide} />
    </View>
  );
};

export default StationsScreen;

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  top: {
    gap: space[3],
    paddingHorizontal: layout.screenPadding,
    paddingBottom: space[3],
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
  },
  titles: { gap: space.half },
  list: {
    flexGrow: 1,
    gap: space[3],
    paddingHorizontal: layout.screenPadding,
    paddingTop: space[1],
  },
  grow: {
    flex: 1,
  },
});
