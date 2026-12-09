import { useContext, useRef, type ComponentRef } from 'react';
import { FlatList, RefreshControl, StyleSheet, View, type TextInput } from 'react-native';

import { BottomTabBarHeightContext } from 'expo-router/tabs';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppFade, AppSearchBar, AppText } from '@/shared/components';

import StationListCard from '../components/StationListCard';
import StationsEmpty from '../components/StationsEmpty';
import StationsHeaderArt from '../components/StationsHeaderArt';
import StationSkeletons from '../components/StationSkeletons';

import { useTheme } from '@/shared/theme';

import { dropIn, listRiseIn, riseIn } from '@/shared/utils/motion';

import { LIST_COPY, LOAD_MORE_THRESHOLD } from '../constants/stations.constants';
import { useStationList } from '../hooks/useStationList';

type StationsScreenProps = {
  focusSearch?: boolean;
};

const StationsScreen = ({ focusSearch = false }: StationsScreenProps) => {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const tabBarHeight = useContext(BottomTabBarHeightContext) ?? 0;
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const list = useStationList({ focusSearch, inputRef });

  return (
    <View style={[styles.screen, { backgroundColor: t.colors.bg }]}>
      <View
        style={{
          gap: t.space[3],
          paddingTop: insets.top + t.space[2],
          paddingHorizontal: t.layout.screenPadding,
          paddingBottom: t.space[3],
        }}
      >
        <AppFade id="stations-wash" color={t.colors.accent} from={0.22} to={0} top />
        <View style={[styles.header, { gap: t.space[3] }]}>
          <Animated.View entering={riseIn(0)} style={[styles.grow, { gap: t.space[1] / 2 }]}>
            <AppText variant="title2" accessibilityRole="header">
              {LIST_COPY.title}
            </AppText>
            <AppText variant="caption" tone="secondary">
              {LIST_COPY.subtitle}
            </AppText>
          </Animated.View>
          <Animated.View entering={riseIn(1)}>
            <StationsHeaderArt size={t.space[12] + t.space[4]} />
          </Animated.View>
        </View>
        <Animated.View entering={dropIn(2)}>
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
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          flexGrow: 1,
          gap: t.space[3],
          paddingHorizontal: t.layout.screenPadding,
          paddingTop: t.space[1],
          paddingBottom: tabBarHeight + t.space[4],
        }}
        refreshControl={
          <RefreshControl
            refreshing={list.refreshing}
            onRefresh={() => void list.refresh()}
            tintColor={t.colors.accentText}
          />
        }
      />
    </View>
  );
};

export default StationsScreen;

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  grow: {
    flex: 1,
  },
});
