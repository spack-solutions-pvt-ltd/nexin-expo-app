import { StyleSheet, View } from 'react-native';

import { Bell, MapPin } from 'lucide-react-native';

import { AppButton, AppText } from '@/shared/components';

import PermissionCard from '../components/PermissionCard';
import SetupLayout from '../components/SetupLayout';

import { space } from '@/shared/theme';

import { PERMISSIONS_COPY } from '../constants/setup.constants';
import { usePermissionsSetup } from '../hooks/usePermissionsSetup';

const PermissionsScreen = () => {
  const perms = usePermissionsSetup();

  return (
    <SetupLayout
      step={3}
      title={PERMISSIONS_COPY.title}
      subtitle={PERMISSIONS_COPY.subtitle}
      footer={<AppButton label="Continue" onPress={perms.finish} />}
    >
      <View style={styles.list}>
        <PermissionCard
          icon={MapPin}
          title={PERMISSIONS_COPY.location.title}
          description={PERMISSIONS_COPY.location.description}
          status={perms.status.location}
          pending={perms.pending === 'location'}
          onAllow={() => perms.allow('location')}
        />
        <PermissionCard
          icon={Bell}
          title={PERMISSIONS_COPY.notifications.title}
          description={PERMISSIONS_COPY.notifications.description}
          status={perms.status.notifications}
          pending={perms.pending === 'notifications'}
          onAllow={() => perms.allow('notifications')}
        />
        <View style={styles.notes}>
          <AppText variant="caption" tone="secondary">
            {PERMISSIONS_COPY.locationNote}
          </AppText>
          <AppText variant="caption" tone="secondary">
            {PERMISSIONS_COPY.settingsNote}
          </AppText>
        </View>
      </View>
    </SetupLayout>
  );
};

export default PermissionsScreen;

const styles = StyleSheet.create({
  list: { gap: space[3] },
  notes: { gap: space[1], paddingHorizontal: space[1], marginTop: space[2] },
});
