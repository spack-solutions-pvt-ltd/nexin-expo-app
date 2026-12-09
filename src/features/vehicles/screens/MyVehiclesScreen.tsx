import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

import { Plus } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppButton, AppDialog, AppFade, AppPageHeader } from '@/shared/components';

import VehicleActionsSheet from '../components/VehicleActionsSheet';
import VehicleList from '../components/VehicleList';

import { layout, space, useTheme } from '@/shared/theme';

import { VEHICLES_COPY, VEHICLES_HREF } from '../constants/vehicles.constants';
import { useMyVehicles } from '../hooks/useMyVehicles';

// My Vehicles (BLUEPRINT E3): the primary vehicle first, each card with ⋯ for Edit / Make
// primary / Delete and the auto-charge switch; Add Vehicle pinned at the bottom.
const MyVehiclesScreen = () => {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const list = useMyVehicles();
  const deleting = list.deleteFor;

  const deleteMessage = deleting
    ? [
        VEHICLES_COPY.deleteBody(list.title(deleting), deleting.regNo),
        deleting.isPrimary ? VEHICLES_COPY.deletePrimary : null,
        list.isOnly ? VEHICLES_COPY.deleteOnly : null,
      ]
        .filter(Boolean)
        .join(' ')
    : undefined;

  return (
    <View style={[styles.screen, { backgroundColor: t.colors.bg }]}>
      <View pointerEvents="none" style={[styles.wash, { height: insets.top + space[12] * 4 }]}>
        <AppFade id="vehicles-wash" color={t.colors.accent} from={0.22} to={0} top />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingTop: insets.top + space[2] }]}
        refreshControl={
          <RefreshControl
            refreshing={list.refreshing}
            onRefresh={list.refresh}
            tintColor={t.colors.accentText}
            progressViewOffset={insets.top}
          />
        }
      >
        <View style={styles.header}>
          <AppPageHeader
            title={VEHICLES_COPY.title}
            subtitle={
              list.vehicles.length ? VEHICLES_COPY.count(list.vehicles.length) : VEHICLES_COPY.empty
            }
            fallbackHref={VEHICLES_HREF.profile}
          />
        </View>
        <VehicleList
          loading={list.loading}
          failed={list.failed}
          errorMessage={list.errorMessage}
          empty={list.empty}
          vehicles={list.vehicles}
          title={list.title}
          isBusy={list.isBusy}
          onRetry={list.retry}
          onOpen={list.openEdit}
          onMore={list.openSheet}
          onToggleAutoCharge={list.toggleAutoCharge}
        />
      </ScrollView>

      <View
        style={[
          styles.footer,
          {
            paddingBottom: Math.max(insets.bottom, space[4]),
            borderTopColor: t.colors.border,
            backgroundColor: t.colors.bg,
          },
        ]}
      >
        <AppButton label={VEHICLES_COPY.add} icon={Plus} onPress={list.openAdd} />
      </View>

      <VehicleActionsSheet
        open={list.sheetFor !== null}
        title={list.sheetFor ? list.title(list.sheetFor) : ''}
        isPrimary={!!list.sheetFor?.isPrimary}
        onClose={list.closeSheet}
        onEdit={() => list.sheetFor && list.openEdit(list.sheetFor)}
        onMakePrimary={() => list.sheetFor && list.makePrimary(list.sheetFor)}
        onDelete={() => list.sheetFor && list.askDelete(list.sheetFor)}
      />

      <AppDialog
        open={deleting !== null}
        title={VEHICLES_COPY.deleteTitle}
        message={deleteMessage}
        confirmLabel={VEHICLES_COPY.remove}
        cancelLabel={VEHICLES_COPY.cancel}
        onConfirm={list.confirmDelete}
        onCancel={list.cancelDelete}
        loading={list.deleting}
        destructive
      />
    </View>
  );
};

export default MyVehiclesScreen;

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  wash: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  content: {
    flexGrow: 1,
    gap: space[3],
    paddingHorizontal: layout.screenPadding,
    paddingBottom: space[6],
  },
  header: { marginBottom: space[2] },
  footer: {
    paddingHorizontal: layout.screenPadding,
    paddingTop: space[3],
    borderTopWidth: layout.hairline,
  },
});
