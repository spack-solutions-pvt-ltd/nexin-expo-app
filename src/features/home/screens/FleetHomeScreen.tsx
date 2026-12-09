import { StyleSheet, View } from 'react-native';

import { AppButton, AppPlaceholderScreen } from '@/shared/components';

import { LogoutDialog, useLogoutConfirm } from '@/features/auth';

import { space } from '@/shared/theme';

const FleetHomeScreen = () => {
  const logout = useLogoutConfirm();

  return (
    <AppPlaceholderScreen
      title="Fleet"
      description="Your assigned vehicle and running session will show here."
    >
      <View style={styles.actions}>
        <AppButton
          label="Log out"
          variant="secondary"
          loading={logout.leaving}
          onPress={logout.ask}
        />
      </View>
      <LogoutDialog state={logout} />
    </AppPlaceholderScreen>
  );
};

export default FleetHomeScreen;

const styles = StyleSheet.create({
  actions: { marginTop: space[6] },
});
