import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Building2, Copy, Navigation, Phone, type LucideIcon } from 'lucide-react-native';

import { AppEmptyState, AppPressable, AppText } from '@/shared/components';

import AccessBadge from './AccessBadge';
import AmenityChip from './AmenityChip';
import MapPreview from './MapPreview';
import OpeningHoursCard from './OpeningHoursCard';

import { layout, radius, space, useTheme } from '@/shared/theme';

import { brand } from '@/core/config';

import {
  ACCESS_COPY,
  CARD_COPY,
  DETAILS_COPY,
  OPENING_COPY,
  pad2,
} from '../constants/stations.constants';
import { useStationMeta } from '../hooks/useStationMeta';
import type { StationDetails } from '../types/stations.types';
import { formatDistance } from '../utils/geo';

type StationInfoProps = {
  station: StationDetails;
  distance: number | null;
  eta: string | null;
  onCopyAddress: () => void;
  onCall: () => void;
  onDirections: () => void;
};

type Fact = { value: string; label: string; color?: string; mark?: ReactNode };

type ActionPillProps = {
  icon: LucideIcon;
  label: string;
  accessibilityLabel: string;
  primary?: boolean;
  onPress: () => void;
};

const MAP_HEIGHT = 108;

const ActionPill = ({
  icon: Icon,
  label,
  accessibilityLabel,
  primary,
  onPress,
}: ActionPillProps) => {
  const t = useTheme();
  const ink = primary ? t.colors.onAccent : t.colors.textPrimary;

  return (
    <AppPressable
      onPress={onPress}
      haptic="light"
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={[
        styles.row,
        styles.grow,
        styles.center,
        styles.pill,
        {
          borderWidth: primary ? 0 : layout.hairline,
          borderColor: t.colors.borderStrong,
          backgroundColor: primary ? t.colors.accent : t.colors.surface,
        },
      ]}
    >
      <Icon color={ink} size={t.icon.meta} strokeWidth={t.icon.stroke} />
      <AppText variant="subhead" style={{ fontFamily: t.type.headline.fontFamily, color: ink }}>
        {label}
      </AppText>
    </AppPressable>
  );
};

// Anything without data is left out.
const StationInfo = ({
  station,
  distance,
  eta,
  onCopyAddress,
  onCall,
  onDirections,
}: StationInfoProps) => {
  const t = useTheme();
  const meta = useStationMeta(station);
  const connectors = station.chargers.reduce((sum, charger) => sum + charger.connectors.length, 0);
  const types = [
    ...new Set(
      station.chargers.flatMap(charger =>
        charger.connectors.flatMap(connector => (connector.portType ? [connector.portType] : [])),
      ),
    ),
  ];
  const route =
    distance !== null
      ? [formatDistance(distance, brand.locale), eta].filter(Boolean).join(' · ')
      : null;

  const candidates: (Fact | null)[] = [
    // The opening hours card below says more when the server sends the hours.
    meta?.open24x7 && !station.openingHours
      ? { value: CARD_COPY.open24x7, label: DETAILS_COPY.hours, color: t.colors.successText }
      : null,
    meta?.ago ? { value: meta.ago, label: DETAILS_COPY.lastUsed } : null,
    station.chargers.length
      ? { value: pad2(station.chargers.length), label: DETAILS_COPY.chargerCount }
      : null,
    connectors ? { value: pad2(connectors), label: DETAILS_COPY.connectorCount } : null,
    types.length ? { value: types.join(', '), label: DETAILS_COPY.connectorType } : null,
    // Public / Private get the station cards' badge; any other type is plain text.
    station.access
      ? {
          value: ACCESS_COPY[station.access],
          label: DETAILS_COPY.access,
          mark: <AccessBadge access={station.access} compact />,
        }
      : station.accessType
        ? { value: station.accessType, label: DETAILS_COPY.access }
        : null,
  ];
  const facts = candidates.filter((fact): fact is Fact => fact !== null);
  const factRows = facts.reduce<Fact[][]>((rows, fact, position) => {
    if (position % 2 === 0) rows.push([fact]);
    else rows[rows.length - 1]!.push(fact);
    return rows;
  }, []);

  if (
    !station.address &&
    !facts.length &&
    !station.phone &&
    !station.amenities.length &&
    !station.openingHours
  ) {
    return (
      <AppEmptyState
        icon={Building2}
        title={DETAILS_COPY.noInfo}
        description={DETAILS_COPY.noInfoBody}
      />
    );
  }

  const card = [
    styles.card,
    { borderColor: t.colors.border, backgroundColor: t.colors.surfaceRaised },
  ];

  return (
    <View style={styles.list}>
      {station.address ? (
        <View style={[styles.clip, card]}>
          <MapPreview height={MAP_HEIGHT} label={route} onPress={onDirections} />
          <View style={styles.addressBody}>
            <View style={styles.tight}>
              <AppText variant="caption" tone="secondary" style={styles.overline}>
                {DETAILS_COPY.address}
              </AppText>
              <AppText variant="subhead" style={{ fontFamily: t.type.headline.fontFamily }}>
                {station.address}
              </AppText>
            </View>
            <View style={[styles.row, styles.list]}>
              <ActionPill
                icon={Copy}
                label={DETAILS_COPY.copy}
                accessibilityLabel={`${DETAILS_COPY.copy} ${DETAILS_COPY.address}`}
                onPress={onCopyAddress}
              />
              <ActionPill
                icon={Navigation}
                label={DETAILS_COPY.directionsShort}
                accessibilityLabel={DETAILS_COPY.directions}
                primary
                onPress={onDirections}
              />
            </View>
          </View>
        </View>
      ) : null}

      {station.openingHours ? (
        <View style={styles.section}>
          <AppText
            variant="caption"
            tone="secondary"
            accessibilityRole="header"
            style={[styles.overline, styles.label]}
          >
            {OPENING_COPY.title}
          </AppText>
          <OpeningHoursCard hours={station.openingHours} />
        </View>
      ) : null}

      {factRows.map(row => (
        <View key={row[0]!.label} style={[styles.stretch, styles.list]}>
          {row.map(fact => (
            <View key={fact.label} style={[styles.grow, card, styles.fact]}>
              <View style={[styles.row, styles.factValue]}>
                {fact.mark}
                <AppText
                  variant="subhead"
                  tabular
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  style={[
                    styles.shrink,
                    { fontFamily: t.type.headline.fontFamily },
                    fact.color ? { color: fact.color } : null,
                  ]}
                >
                  {fact.value}
                </AppText>
              </View>
              <AppText variant="caption" tone="secondary">
                {fact.label}
              </AppText>
            </View>
          ))}
          {row.length === 1 ? <View style={styles.grow} /> : null}
        </View>
      ))}

      {station.phone ? (
        <View style={[styles.row, card, styles.help]}>
          <View style={styles.grow}>
            <AppText variant="caption" tone="secondary">
              {DETAILS_COPY.helpLine}
            </AppText>
            <AppText variant="subhead" tabular style={{ fontFamily: t.type.headline.fontFamily }}>
              {station.phone}
            </AppText>
          </View>
          <AppPressable
            onPress={onCall}
            haptic="light"
            accessibilityRole="button"
            accessibilityLabel={DETAILS_COPY.call}
            style={[styles.center, styles.call, { backgroundColor: t.colors.textPrimary }]}
          >
            <Phone color={t.colors.surface} size={t.icon.meta} strokeWidth={t.icon.stroke} />
          </AppPressable>
        </View>
      ) : null}

      {station.amenities.length ? (
        <View style={styles.amenities}>
          <AppText
            variant="caption"
            tone="secondary"
            accessibilityRole="header"
            style={[styles.overline, styles.label]}
          >
            {DETAILS_COPY.amenities}
          </AppText>
          <View style={[styles.wrap, styles.list]}>
            {station.amenities.map(amenity => (
              <AmenityChip key={amenity} label={amenity} withIcon />
            ))}
          </View>
        </View>
      ) : null}
    </View>
  );
};

export default StationInfo;

const styles = StyleSheet.create({
  list: { gap: space[2] },
  tight: { gap: space.half },
  card: { borderRadius: radius.card, borderWidth: layout.hairline },
  pill: { gap: space[2], height: space[10], borderRadius: radius.pill },
  addressBody: { gap: space[2] + space[1], padding: space[3] },
  fact: { gap: space.half, paddingHorizontal: space[3], paddingVertical: space[2] + space.half },
  factValue: { gap: space[2] },
  shrink: { flexShrink: 1 },
  help: { gap: space[3], padding: space[3] },
  call: { width: space[8] + space[1], height: space[8] + space[1], borderRadius: radius.pill },
  amenities: { gap: space[2], marginTop: space[2] },
  section: { gap: space[2], marginVertical: space[1] },
  label: { paddingHorizontal: space[1] },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stretch: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  grow: {
    flex: 1,
  },
  clip: {
    overflow: 'hidden',
  },
  wrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  overline: {
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
});
