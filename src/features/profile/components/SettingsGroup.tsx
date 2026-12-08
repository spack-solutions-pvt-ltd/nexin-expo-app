import { StyleSheet, Switch, View } from 'react-native';

import { AppSegmentedControl, AppText } from '@/shared/components';

import ProfileGroup from './ProfileGroup';
import ProfileIcon from './ProfileIcon';
import ProfileRow from './ProfileRow';

import { radius, space, useTheme, type AppearancePreference } from '@/shared/theme';

import { SETTINGS_COPY } from '../constants/profile.constants';

type SettingsGroupProps = {
  appearance: AppearancePreference;
  onAppearance: (value: AppearancePreference) => void;
  notificationsKnown: boolean;
  notificationsEnabled: boolean;
  notificationsBusy: boolean;
  notificationsSubtitle: string;
  onToggleNotifications: () => void;
};

const APPEARANCES: AppearancePreference[] = ['system', 'light', 'dark'];

// Appearance (system / light / dark) and the push notifications switch.
const SettingsGroup = ({
  appearance,
  onAppearance,
  notificationsKnown,
  notificationsEnabled,
  notificationsBusy,
  notificationsSubtitle,
  onToggleNotifications,
}: SettingsGroupProps) => {
  const t = useTheme();
  const switchDisabled = !notificationsKnown || notificationsBusy;

  return (
    <ProfileGroup title={SETTINGS_COPY.title}>
      <View style={styles.appearance}>
        <View style={styles.row}>
          <View style={[styles.tile, { backgroundColor: t.colors.accentSoft }]}>
            <ProfileIcon name="appearance" />
          </View>
          <View style={styles.text}>
            <AppText variant="subhead" style={{ fontFamily: t.type.headline.fontFamily }}>
              {SETTINGS_COPY.appearance}
            </AppText>
            <AppText variant="caption" tone="secondary">
              {SETTINGS_COPY.appearanceHint[appearance]}
            </AppText>
          </View>
        </View>
        <AppSegmentedControl
          segments={APPEARANCES.map(value => ({
            value,
            label: SETTINGS_COPY.appearanceOptions[value],
          }))}
          value={appearance}
          onChange={onAppearance}
          accessibilityLabel={SETTINGS_COPY.appearanceLabel}
        />
      </View>
      <ProfileRow
        icon={<ProfileIcon name="bell" />}
        title={SETTINGS_COPY.notifications}
        subtitle={notificationsKnown ? notificationsSubtitle : null}
        chevron={false}
        onPress={onToggleNotifications}
        trailing={
          <Switch
            value={notificationsEnabled}
            onValueChange={onToggleNotifications}
            disabled={switchDisabled}
            accessibilityLabel={SETTINGS_COPY.notifications}
            accessibilityState={{ checked: notificationsEnabled, disabled: switchDisabled }}
            trackColor={{ false: t.colors.surfaceSunken, true: t.colors.accent }}
            thumbColor={t.colors.knob}
            ios_backgroundColor={t.colors.surfaceSunken}
          />
        }
      />
    </ProfileGroup>
  );
};

export default SettingsGroup;

const styles = StyleSheet.create({
  appearance: { gap: space[3], paddingVertical: space[3] },
  row: { flexDirection: 'row', alignItems: 'center', gap: space[3] },
  tile: {
    width: space[8] + space[1],
    height: space[8] + space[1],
    borderRadius: radius.control,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { flex: 1, gap: space[1] / 2 },
});
