import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { ArrowUpRight, Clock, Zap } from 'lucide-react-native';

import { AppChevron, AppPressable, AppText } from '@/shared/components';

import AccessBadge from './AccessBadge';

import { icon, layout, radius, space, useTheme, withAlpha, type Theme } from '@/shared/theme';

import { brand } from '@/core/config';
import { formatRate } from '@/shared/utils/money';

import { CARD_COPY, moreCells } from '../constants/stations.constants';
import { useStationMeta } from '../hooks/useStationMeta';
import type { NearbyStation } from '../types/stations.types';
import { CONNECTOR_GROUP_COLOR, CONNECTOR_GROUP_ORDER } from '../utils/connector';
import { formatDistance } from '../utils/geo';
import { initial } from '../utils/nearby';
import { availabilityOf, type Availability } from '../utils/status';

type StationListCardProps = {
  station: NearbyStation;
  onPress: (stationId: string) => void;
  // Without it there is no distance pill.
  onDirections?: (station: NearbyStation) => void;
  // Replaces the logo slot (Favourite Spots puts its heart there).
  corner?: ReactNode;
  // Smaller, for the map's nearby sheet.
  compact?: boolean;
};

type SpecTokenProps = {
  label: string;
  icon?: 'bolt' | 'clock';
};

// More connectors than this collapse into a "+N".
const MAX_CELLS = 8;
const CELL = 10;
const LOGO = 40;
const CELL_RADIUS = 3;
// Unavailable and Faulted cells are a lighter grey so the working ones stand out.
const OFF_ALPHA = 0.45;
// Glow and top sheen, like the access badge beside the name.
const GLOW_ALPHA = 0.45;
const SHEEN = 0.3;
const TOKEN_ICON = icon.meta - 4;

const toneColors = (t: Theme, tone: Availability['tone']) => {
  switch (tone) {
    case 'success':
      return { dot: t.colors.success, ink: t.colors.successText };
    case 'caution':
      return { dot: t.colors.caution, ink: t.colors.caution };
    case 'warning':
      return { dot: t.colors.warning, ink: t.colors.warningText };
    default:
      return { dot: t.colors.textTertiary, ink: t.colors.textSecondary };
  }
};

// "Open 24/7" on soft green, so it reads as good news at a glance.
const SpecToken = ({ label, icon }: SpecTokenProps) => {
  const t = useTheme();
  const open = icon === 'clock';
  const ink = open ? t.colors.successText : t.colors.accentText;

  return (
    <View
      style={[
        styles.row,
        styles.token,
        { backgroundColor: open ? t.colors.successSoft : t.colors.surfaceSunken },
      ]}
    >
      {icon === 'bolt' ? (
        <Zap color={ink} fill={ink} size={TOKEN_ICON} strokeWidth={t.icon.stroke} />
      ) : null}
      {open ? <Clock color={ink} size={TOKEN_ICON} strokeWidth={t.icon.stroke} /> : null}
      <AppText
        variant="caption"
        tabular
        style={open ? { fontFamily: t.type.headline.fontFamily, color: ink } : undefined}
      >
        {label}
      </AppText>
    </View>
  );
};

const StationListCard = ({
  station,
  onPress,
  onDirections,
  corner,
  compact = false,
}: StationListCardProps) => {
  const t = useTheme();
  const availability = availabilityOf(station);
  const meta = useStationMeta(station);
  const hasSpecs =
    station.access !== null ||
    station.maxPowerKw !== null ||
    station.pricePerKwhPaise !== null ||
    meta?.open24x7;
  const tone = toneColors(t, availability.tone);
  const km = station.distanceKm;
  const cell = compact ? CELL - 2 : CELL;
  const { availableConnectors: free, totalConnectors: total } = station;
  const cells = total !== null && total > 0 ? Math.min(total, MAX_CELLS) : 0;
  const groups = station.connectorGroups;
  // Green, blue, yellow, grey cells; without the counts only free connectors light up.
  const cellColors: { color: string; off: boolean }[] = groups
    ? CONNECTOR_GROUP_ORDER.flatMap(group =>
        Array.from({ length: Math.min(groups[group], cells) }, () => ({
          color: t.colors.status.connector[CONNECTOR_GROUP_COLOR[group]].main,
          off: group === 'unavailableFaulted',
        })),
      )
    : Array.from(
        { length: availability.tone === 'success' && free !== null ? Math.min(free, cells) : 0 },
        () => ({ color: tone.dot, off: false }),
      );
  const extra = total !== null && total > MAX_CELLS ? total - MAX_CELLS : 0;

  return (
    <AppPressable
      onPress={() => onPress(station.id)}
      accessibilityRole="button"
      accessibilityLabel={`${station.name}, ${availability.label}`}
      style={[
        styles.clip,
        styles.card,
        compact ? styles.cardCompact : styles.cardRegular,
        { borderColor: t.colors.borderStrong, backgroundColor: t.colors.surfaceRaised },
      ]}
    >
      <View style={styles.top}>
        <View style={[styles.grow, compact ? styles.infoCompact : styles.infoRegular]}>
          <View>
            <AppText
              variant={compact ? 'subhead' : 'headline'}
              numberOfLines={1}
              style={compact ? { fontFamily: t.type.headline.fontFamily } : undefined}
            >
              {station.name}
            </AppText>
            {station.address ? (
              <AppText variant="caption" tone="secondary" numberOfLines={1}>
                {station.address}
              </AppText>
            ) : null}
          </View>
          {hasSpecs ? (
            <View style={[styles.row, styles.wrap, styles.specs]}>
              <AccessBadge access={station.access} compact />
              {station.maxPowerKw !== null ? (
                <SpecToken label={`${station.maxPowerKw} kW`} icon="bolt" />
              ) : null}
              {station.pricePerKwhPaise !== null ? (
                <SpecToken label={`${formatRate(station.pricePerKwhPaise)}${CARD_COPY.price}`} />
              ) : null}
              {meta?.open24x7 ? <SpecToken label={CARD_COPY.open24x7} icon="clock" /> : null}
            </View>
          ) : null}
        </View>

        {corner ?? (
          // TODO(backend): operator logo; the station's initial until the API sends one.
          <View
            style={[
              styles.center,
              styles.logo,
              { borderColor: t.colors.border, backgroundColor: t.colors.surfaceRaised },
            ]}
          >
            <AppText variant="headline" style={{ color: t.colors.accentText }}>
              {initial(station.name)}
            </AppText>
          </View>
        )}
        <View style={[styles.center, styles.chevron]}>
          <AppChevron />
        </View>
      </View>

      <View style={[styles.row, styles.bottom]}>
        <View style={[styles.grow, styles.meter]}>
          {cells ? (
            <View style={[styles.row, styles.cells]}>
              {Array.from({ length: cells }, (_, index) => {
                const on = cellColors[index];
                return (
                  <View
                    key={index}
                    style={[
                      styles.cell,
                      {
                        width: cell,
                        height: cell,
                        backgroundColor: on?.color ?? withAlpha(t.colors.textPrimary, 0.08),
                        boxShadow: on ? `0 1px 4px ${withAlpha(on.color, GLOW_ALPHA)}` : undefined,
                        opacity: on?.off ? OFF_ALPHA : 1,
                      },
                    ]}
                  >
                    {on ? (
                      <View
                        style={[
                          styles.sheen,
                          { backgroundColor: withAlpha(t.colors.onAccent, SHEEN) },
                        ]}
                      />
                    ) : null}
                  </View>
                );
              })}
              {extra ? (
                <AppText variant="caption" tone="tertiary" tabular>
                  {moreCells(extra)}
                </AppText>
              ) : null}
            </View>
          ) : null}
          <AppText variant="caption" numberOfLines={1}>
            <AppText
              variant="caption"
              style={{ fontFamily: t.type.headline.fontFamily, color: tone.ink }}
            >
              {availability.label}
            </AppText>
            {meta?.lastUsed ? (
              <AppText variant="caption" tone="tertiary" tabular>
                {`  ·  ${meta.lastUsed}`}
              </AppText>
            ) : null}
          </AppText>
        </View>

        {onDirections ? (
          <AppPressable
            onPress={() => onDirections(station)}
            haptic="light"
            accessibilityRole="button"
            accessibilityLabel={`${CARD_COPY.directions} ${station.name}`}
            hitSlop={space[2]}
            style={[
              styles.row,
              styles.pill,
              compact ? styles.pillCompact : styles.pillRegular,
              {
                paddingLeft: km !== null ? space[3] + (compact ? 0 : space[1]) : space[2],
                backgroundColor: t.colors.textPrimary,
              },
            ]}
          >
            {km !== null ? (
              <AppText
                variant={compact ? 'caption' : 'subhead'}
                tabular
                style={{ fontFamily: t.type.headline.fontFamily, color: t.colors.surface }}
              >
                {formatDistance(km, brand.locale)}
              </AppText>
            ) : null}
            <ArrowUpRight color={t.colors.surface} size={t.icon.meta} strokeWidth={t.icon.stroke} />
          </AppPressable>
        ) : null}
      </View>
    </AppPressable>
  );
};

export default StationListCard;

const styles = StyleSheet.create({
  clip: {
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  wrap: {
    flexWrap: 'wrap',
  },
  top: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space[3],
  },
  card: { borderRadius: radius.card, borderWidth: layout.hairline },
  cardRegular: { gap: space[3], padding: space[4] },
  cardCompact: { gap: space[2] + space.half, padding: space[3] },
  infoRegular: { gap: space[2] },
  infoCompact: { gap: space[1] + space.half },
  specs: { gap: space[1] + space.half },
  token: {
    gap: space.half,
    height: space[5],
    paddingHorizontal: space[2],
    borderRadius: radius.pill,
  },
  // Centred on the logo slot beside it.
  chevron: { height: LOGO },
  logo: {
    width: LOGO,
    height: LOGO,
    borderRadius: radius.control,
    borderWidth: layout.hairline,
  },
  bottom: { gap: space[3] },
  meter: { gap: space[1] + space.half },
  cells: { gap: space[1] - 1 },
  cell: { borderRadius: CELL_RADIUS },
  sheen: {
    height: '50%',
    borderTopLeftRadius: CELL_RADIUS,
    borderTopRightRadius: CELL_RADIUS,
  },
  pill: { gap: space[1], paddingRight: space[2] + space.half, borderRadius: radius.pill },
  pillRegular: { height: space[8] + space[1] },
  pillCompact: { height: space[8] },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  grow: {
    flex: 1,
  },
});
