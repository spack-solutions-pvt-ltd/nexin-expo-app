import { ScrollView, StyleSheet } from 'react-native';

import { AppChip } from '@/shared/components';

import { layout, space } from '@/shared/theme';

import { KIND_LABEL, NOTIFICATIONS_COPY } from '../constants/notifications.constants';
import type { NotificationFilter } from '../types/notifications.types';

type FilterChipsProps = {
  filters: { value: NotificationFilter; count: number }[];
  value: NotificationFilter;
  onChange: (value: NotificationFilter) => void;
};

// Six categories don't fit a segmented control, so they scroll sideways as chips, edge to edge.
const FilterChips = ({ filters, value, onChange }: FilterChipsProps) => {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      accessibilityRole="tablist"
      accessibilityLabel={NOTIFICATIONS_COPY.filtersLabel}
      style={styles.scroller}
      contentContainerStyle={styles.chips}
    >
      {filters.map(filter => {
        const selected = filter.value === value;
        return (
          <AppChip
            key={filter.value}
            role="tab"
            label={filter.value === 'all' ? NOTIFICATIONS_COPY.all : KIND_LABEL[filter.value]}
            count={filter.count}
            selected={selected}
            onPress={() => !selected && onChange(filter.value)}
          />
        );
      })}
    </ScrollView>
  );
};

export default FilterChips;

const styles = StyleSheet.create({
  // Scrolls edge to edge while the first chip lines up with the screen padding.
  scroller: { marginHorizontal: -layout.screenPadding },
  chips: { gap: space[2], paddingHorizontal: layout.screenPadding },
});
