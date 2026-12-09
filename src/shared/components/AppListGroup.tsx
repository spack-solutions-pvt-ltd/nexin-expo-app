import { Children, Fragment, isValidElement, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { LIST_ICON_BOX, type AppListRowProps } from './AppListRow';
import AppText from './AppText';

import { layout, radius, space, useTheme } from '@/shared/theme';

export type AppListGroupProps = {
  title?: string;
  footer?: string;
  children: ReactNode;
};

const AppListGroup = ({ title, footer, children }: AppListGroupProps) => {
  const t = useTheme();
  const rows = Children.toArray(children).filter(isValidElement);
  const hasIcons = rows.some(r => (r.props as Partial<AppListRowProps>).icon != null);
  const inset = space[4] + (hasIcons ? LIST_ICON_BOX + space[3] : 0);

  return (
    <View style={styles.group}>
      {title ? (
        <AppText variant="subhead" tone="secondary" accessibilityRole="header" style={styles.note}>
          {title}
        </AppText>
      ) : null}
      <View
        style={[styles.card, { backgroundColor: t.colors.surface, borderColor: t.colors.border }]}
      >
        {rows.map((row, i) => (
          <Fragment key={row.key ?? i}>
            {i > 0 ? (
              <View
                style={[styles.divider, { marginLeft: inset, backgroundColor: t.colors.border }]}
              />
            ) : null}
            {row}
          </Fragment>
        ))}
      </View>
      {footer ? (
        <AppText variant="caption" tone="tertiary" style={styles.note}>
          {footer}
        </AppText>
      ) : null}
    </View>
  );
};

export default AppListGroup;

const styles = StyleSheet.create({
  group: { gap: space[2] },
  note: { paddingHorizontal: space[1] },
  card: { borderRadius: radius.card, borderWidth: layout.hairline, overflow: 'hidden' },
  divider: { height: layout.hairline },
});
