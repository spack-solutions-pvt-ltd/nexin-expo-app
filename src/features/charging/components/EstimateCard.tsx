import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { BatteryCharging, ChevronDown, Timer, Zap, type LucideIcon } from 'lucide-react-native';

import { AppCard, AppFade, AppPressable, AppText } from '@/shared/components';

import { icon, layout, radius, space, useTheme, withAlpha } from '@/shared/theme';

import { brand } from '@/core/config';
import { formatPaise, taxLines } from '@/shared/utils/money';

import { CHARGING_COPY } from '../constants/charging.constants';
import type { Estimate } from '../types/charging.types';
import { batteryAfter, formatGain, formatKwh, minutesFor } from '../utils/pricing';

type EstimateCardProps = {
  estimate: Estimate;
  gstPercent: number;
  // Only the Battery % tab knows where the battery starts.
  range: { start: number; end: number } | null;
  powerKw: number | null;
};

type TileProps = {
  id: string;
  icon: LucideIcon;
  value: string;
  label: string;
  fill: string;
  ink: string;
};

const SOFT = 0.14;
const TILE_ICON = 14;

const Tile = ({ id, icon: Icon, value, label, fill, ink }: TileProps) => {
  const t = useTheme();
  return (
    <View
      accessible
      accessibilityLabel={`${label}, ${value}`}
      style={[
        styles.grow,
        styles.clip,
        styles.tile,
        { borderColor: t.colors.borderStrong, backgroundColor: t.colors.surfaceRaised },
      ]}
    >
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <AppFade id={`tile-${id}`} color={fill} from={0.1} to={0} top />
      </View>
      <View style={[styles.row, styles.labelRow]}>
        <View style={[styles.center, styles.tileIcon, { backgroundColor: withAlpha(fill, SOFT) }]}>
          <Icon color={ink} size={TILE_ICON} strokeWidth={2} />
        </View>
        <AppText variant="caption" tone="secondary" numberOfLines={1} style={styles.grow}>
          {label}
        </AppText>
      </View>
      <AppText
        variant="subhead"
        tabular
        numberOfLines={1}
        adjustsFontSizeToFit
        style={{ fontFamily: t.type.headline.fontFamily }}
      >
        {value}
      </AppText>
    </View>
  );
};

const EstimateCard = ({ estimate, gstPercent, range, powerKw }: EstimateCardProps) => {
  const t = useTheme();
  const [open, setOpen] = useState(false);
  const battery = () => {
    if (estimate.batteryGain === null || estimate.kwh <= 0) return '–';
    if (range) return `${range.start}→${batteryAfter(range.start, estimate.batteryGain)}%`;
    return formatGain(estimate.batteryGain);
  };
  const minutes = minutesFor(estimate.kwh, powerKw);
  const taxes = taxLines(estimate.taxPaise, gstPercent, brand.taxModel);
  const taxLabel = (kind: 'cgst' | 'sgst' | 'gst', rate: string | null) => {
    if (rate === null) return CHARGING_COPY.tax;
    if (kind === 'cgst') return CHARGING_COPY.cgst(rate);
    if (kind === 'sgst') return CHARGING_COPY.sgst(rate);
    return CHARGING_COPY.gst(rate);
  };
  const rows = [
    { label: CHARGING_COPY.chargingCost, paise: estimate.basePaise },
    ...taxes.map(line => ({ label: taxLabel(line.kind, line.rate), paise: line.paise })),
  ];

  return (
    <AppCard elevation="elevated" style={styles.card}>
      <AppText
        variant="subhead"
        accessibilityRole="header"
        style={{ fontFamily: t.type.headline.fontFamily }}
      >
        {CHARGING_COPY.youGet}
      </AppText>
      <View style={[styles.row, styles.gap]}>
        <Tile
          id="energy"
          icon={Zap}
          value={formatKwh(estimate.kwh)}
          label={CHARGING_COPY.kwh}
          fill={t.colors.accent}
          ink={t.colors.accentText}
        />
        <Tile
          id="battery"
          icon={BatteryCharging}
          value={battery()}
          label={CHARGING_COPY.batteryTile}
          fill={t.colors.success}
          ink={t.colors.successText}
        />
        <Tile
          id="time"
          icon={Timer}
          fill={t.colors.warning}
          ink={t.colors.warningText}
          value={minutes !== null ? `~${minutes}` : '–'}
          label={CHARGING_COPY.minutes}
        />
      </View>

      <View style={[styles.breakdown, { borderTopColor: t.colors.border }]}>
        {open
          ? rows.map(row => (
              <View key={row.label} style={[styles.row, styles.between]}>
                <AppText variant="caption" tone="secondary">
                  {row.label}
                </AppText>
                <AppText variant="caption" tabular>
                  {formatPaise(row.paise)}
                </AppText>
              </View>
            ))
          : null}
        <AppPressable
          onPress={() => setOpen(current => !current)}
          feedback="opacity"
          accessibilityRole="button"
          accessibilityLabel={`${CHARGING_COPY.total}, ${formatPaise(estimate.totalPaise)}`}
          accessibilityHint={open ? CHARGING_COPY.hideBreakdown : CHARGING_COPY.showBreakdown}
          accessibilityState={{ expanded: open }}
          style={[styles.row, styles.between, styles.total]}
        >
          <View style={[styles.row, styles.totalLabel]}>
            <AppText variant="subhead" style={{ fontFamily: t.type.headline.fontFamily }}>
              {CHARGING_COPY.total}
            </AppText>
            <ChevronDown
              color={t.colors.textSecondary}
              size={icon.meta}
              strokeWidth={icon.stroke}
              style={{ transform: [{ rotate: open ? '180deg' : '0deg' }] }}
            />
          </View>
          <AppText variant="title3" tabular>
            {formatPaise(estimate.totalPaise)}
          </AppText>
        </AppPressable>
      </View>
    </AppCard>
  );
};

export default EstimateCard;

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  between: {
    justifyContent: 'space-between',
  },
  grow: {
    flex: 1,
  },
  clip: {
    overflow: 'hidden',
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  tile: {
    gap: space[2],
    padding: space[2] + space.half,
    borderRadius: radius.control - space[1],
    borderWidth: layout.hairline,
  },
  tileIcon: { width: space[6], height: space[6], borderRadius: radius.pill },
  labelRow: { gap: space[1] + space.half },
  card: { gap: space[3] + space.half, padding: space[4] },
  gap: { gap: space[2] },
  breakdown: { gap: space[2], paddingTop: space[3], borderTopWidth: layout.hairline },
  total: { minHeight: layout.minTouch - space[1] },
  totalLabel: { gap: space[1] },
});
