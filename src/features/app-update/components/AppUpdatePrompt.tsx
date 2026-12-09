import { StyleSheet, View } from 'react-native';

import { ArrowUpCircle } from 'lucide-react-native';

import { AppButton, AppSheet, AppText } from '@/shared/components';

import { icon, radius, space, useTheme } from '@/shared/theme';

import { UPDATE_COPY } from '../constants/appUpdate.constants';
import { useAppUpdate } from '../hooks/useAppUpdate';

const ICON_BOX = 52;

// Update Available (screen-audit 8.3), over any screen. A forced update has no Later and
// can't be swiped away.
const AppUpdatePrompt = () => {
  const t = useTheme();
  const update = useAppUpdate();

  return (
    <AppSheet open={update.open} onClose={update.later} dismissible={!update.forced}>
      <View style={[styles.row, styles.header]}>
        <View
          style={[
            styles.center,
            styles.iconBox,
            {
              backgroundColor: t.colors.accentSoft,
            },
          ]}
        >
          <ArrowUpCircle
            color={t.colors.accentText}
            size={icon.control}
            strokeWidth={icon.stroke}
          />
        </View>
        <View style={[styles.grow, styles.tight]}>
          <AppText variant="headline" accessibilityRole="header">
            {UPDATE_COPY.title}
          </AppText>
          {update.version ? (
            <AppText variant="caption" tone="secondary" tabular>
              {UPDATE_COPY.version(update.version)}
            </AppText>
          ) : null}
        </View>
      </View>

      <AppText variant="callout" tone="secondary">
        {update.forced ? UPDATE_COPY.forcedBody : UPDATE_COPY.body}
      </AppText>

      <View style={[styles.row, styles.actions]}>
        {update.forced ? null : (
          <AppButton
            label={UPDATE_COPY.later}
            variant="secondary"
            onPress={update.later}
            style={styles.grow}
          />
        )}
        <AppButton
          label={UPDATE_COPY.update}
          icon={ArrowUpCircle}
          onPress={() => void update.updateNow()}
          loading={update.starting}
          style={styles.grow}
        />
      </View>
    </AppSheet>
  );
};

export default AppUpdatePrompt;

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  grow: {
    flex: 1,
  },
  header: { gap: space[3] },
  iconBox: { width: ICON_BOX, height: ICON_BOX, borderRadius: radius.control },
  tight: { gap: space.half },
  actions: { gap: space[2] },
});
