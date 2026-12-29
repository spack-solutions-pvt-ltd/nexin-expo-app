import { StyleSheet } from 'react-native';

import { screen } from '@testing-library/react-native';

import ChargerIdChip from '@/features/stations/components/ChargerIdChip';
import ConnectorRow from '@/features/stations/components/ConnectorRow';
import type { Charger, Connector } from '@/features/stations/types/stations.types';
import { brand } from '@/core/config';
import { buildPalette } from '@/shared/theme/palette';

import { renderWithApp } from '../helpers/render';

jest.mock('@/core/log');

const { chargingText } = buildPalette(brand, 'light');
const chargingDot = brand.connectorStatusColors.charging.main;
const colorOf = (text: string | RegExp) =>
  StyleSheet.flatten(screen.getByText(text).props.style).color;

const connector = (state: Connector['state'], label: string) =>
  ({
    id: '1',
    connectorId: '1',
    portType: 'CCS2',
    state,
    label,
    socPercent: state === 'charging' ? 45 : null,
    minutesToFull: state === 'charging' ? 30 : null,
  }) as Connector;

const show = (item: Connector) =>
  renderWithApp(<ConnectorRow charger={{} as Charger} connector={item} onPress={jest.fn()} />);

it('Charging matches its dot, the battery % is the readable shade, the time is neither', async () => {
  await show(connector('charging', 'Charging'));

  expect(colorOf('Charging')).toBe(chargingDot);
  expect(colorOf('45%')).toBe(chargingText);
  expect(colorOf(/30 min to full/)).not.toBe(chargingText);
});

it('Preparing uses the same colour', async () => {
  await show(connector('preparing', 'Preparing'));
  expect(colorOf('Preparing')).toBe(chargingDot);
});

it('a long charger ID shrinks to fit instead of being cut', async () => {
  const id = 'NEXIN-HYDERABAD-HITECH-CITY-DC-0001';
  await renderWithApp(<ChargerIdChip id={id} onCopy={jest.fn()} />);
  expect(screen.getByText(id).props).toMatchObject({
    numberOfLines: 1,
    adjustsFontSizeToFit: true,
  });
});
