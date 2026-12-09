import { useContext } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

import { BottomTabBarHeightContext } from 'expo-router/tabs';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppDialog, AppFade, AppNotice, AppText } from '@/shared/components';

import DevToolsGroup from '../components/DevToolsGroup';
import ProfileGroup from '../components/ProfileGroup';
import ProfileHeader from '../components/ProfileHeader';
import ProfileHero from '../components/ProfileHero';
import ProfileIcon from '../components/ProfileIcon';
import ProfileRow from '../components/ProfileRow';
import SettingsGroup from '../components/SettingsGroup';
import { LogoutDialog } from '@/features/auth';

import { layout, space, useTheme } from '@/shared/theme';

import { riseIn } from '@/shared/utils/motion';

import { DELETE_COPY, PROFILE_COPY } from '../constants/profile.constants';
import { useProfile } from '../hooks/useProfile';

// Profile tab (BLUEPRINT E1): the account card, counts that link to their screens, support,
// log out and account deletion, then the app version. Rows use the Profile duotone icons.
const ProfileScreen = () => {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const tabBarHeight = useContext(BottomTabBarHeightContext) ?? 0;
  const profile = useProfile();
  const { logout, deletion } = profile;

  return (
    <View style={[styles.screen, { backgroundColor: t.colors.bg }]}>
      <View pointerEvents="none" style={[styles.wash, { height: insets.top + space[12] * 4 }]}>
        <AppFade id="profile-tab-wash" color={t.colors.accent} from={0.22} to={0} top />
      </View>

      <ScrollView
        testID="profile-scroll"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + space[2], paddingBottom: tabBarHeight + space[6] },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={profile.refreshing}
            onRefresh={profile.refresh}
            tintColor={t.colors.accentText}
            progressViewOffset={insets.top}
          />
        }
      >
        <Animated.View entering={riseIn(0)}>
          <ProfileHeader userId={profile.userId} onNotifications={profile.openNotifications} />
        </Animated.View>

        <Animated.View entering={riseIn(1)}>
          <ProfileHero
            name={profile.name}
            initials={profile.initials}
            email={profile.email}
            phone={profile.phone}
            onEdit={profile.openEdit}
          />
        </Animated.View>

        {profile.countsFailed ? (
          <AppNotice
            testID="profile-error"
            tone="danger"
            body={PROFILE_COPY.loadError}
            action={{ label: PROFILE_COPY.retry, onPress: profile.retry }}
          />
        ) : null}

        <Animated.View entering={riseIn(2)}>
          <ProfileGroup title={PROFILE_COPY.account}>
            <ProfileRow
              first
              icon={<ProfileIcon name="car" />}
              title={PROFILE_COPY.vehicles}
              subtitle={profile.vehicles}
              loading={profile.countsLoading}
              onPress={profile.openVehicles}
            />
            <ProfileRow
              icon={<ProfileIcon name="history" />}
              title={PROFILE_COPY.history}
              subtitle={profile.sessions}
              loading={profile.countsLoading}
              onPress={profile.openHistory}
            />
            <ProfileRow
              icon={<ProfileIcon name="heart" />}
              title={PROFILE_COPY.favourites}
              subtitle={profile.favourites}
              loading={profile.countsLoading}
              onPress={profile.openFavourites}
            />
          </ProfileGroup>
        </Animated.View>

        <Animated.View entering={riseIn(3)}>
          <SettingsGroup
            appearance={profile.appearance}
            onAppearance={profile.setAppearance}
            notificationsKnown={profile.notifications.known}
            notificationsEnabled={profile.notifications.enabled}
            notificationsBusy={profile.notifications.busy}
            notificationsSubtitle={profile.notifications.subtitle}
            onToggleNotifications={profile.notifications.toggle}
          />
        </Animated.View>

        {profile.hasSupport ? (
          <Animated.View entering={riseIn(4)}>
            <ProfileGroup title={PROFILE_COPY.support}>
              <ProfileRow
                first
                icon={<ProfileIcon name="support" />}
                title={PROFILE_COPY.help}
                subtitle={PROFILE_COPY.helpBody}
                onPress={profile.openSupport}
              />
            </ProfileGroup>
          </Animated.View>
        ) : null}

        {profile.showDevTools ? (
          <DevToolsGroup onUiKit={profile.openUiKit} onCookieCheck={profile.openCookieCheck} />
        ) : null}

        <Animated.View entering={riseIn(4)} style={styles.section}>
          <ProfileGroup>
            <ProfileRow
              first
              tone="neutral"
              icon={<ProfileIcon name="logout" tone="neutral" />}
              title={logout.leaving ? PROFILE_COPY.loggingOut : PROFILE_COPY.logout}
              chevron={false}
              onPress={logout.leaving ? undefined : logout.ask}
            />
          </ProfileGroup>
          <ProfileGroup>
            <ProfileRow
              first
              tone="danger"
              icon={<ProfileIcon name="delete" tone="danger" />}
              title={PROFILE_COPY.deleteAccount}
              chevron={false}
              onPress={deletion.ask}
            />
          </ProfileGroup>
        </Animated.View>

        <AppText variant="caption" tone="tertiary" align="center" tabular>
          {profile.versionLabel}
        </AppText>
      </ScrollView>

      <LogoutDialog state={logout} />
      <AppDialog
        open={deletion.open}
        title={DELETE_COPY.title}
        message={deletion.message}
        confirmLabel={deletion.confirmLabel}
        cancelLabel={DELETE_COPY.cancel}
        onConfirm={deletion.confirm}
        onCancel={deletion.cancel}
        onClosed={deletion.closed}
        loading={deletion.deleting}
        destructive
      />
    </View>
  );
};

export default ProfileScreen;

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
  content: { gap: space[4], paddingHorizontal: layout.screenPadding },
  section: { gap: space[3] },
});
