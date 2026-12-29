import { StyleSheet } from 'react-native';

import { screen } from '@testing-library/react-native';

import ConnectorRow from '@/features/stations/components/ConnectorRow';
import type { Charger, Connector } from '@/features/stations/types/stations.types';
import { brand } from '@/core/config';
import { buildPalette } from '@/shared/theme/palette';

import { renderWithApp } from '../helpers/render';

jest.mock('@/core/log');

const { accentText } = buildPalette(brand, 'light');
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

it('Charging and its battery % use the readable blue; the time to full does not', async () => {
  await show(connector('charging', 'Charging'));

  expect(colorOf('Charging')).toBe(accentText);
  expect(colorOf('45%')).toBe(accentText);
  expect(colorOf(/30 min to full/)).not.toBe(accentText);
});

it.each([
  ['preparing', 'Preparing'],
  ['engaged', 'Engaged'],
] as const)('%s uses the same colour', async (state, label) => {
  await show(connector(state, label));
  expect(colorOf(label)).toBe(accentText);
});
