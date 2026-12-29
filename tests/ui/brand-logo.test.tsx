import { useEffect } from 'react';
import { Image } from 'react-native';

import { act, fireEvent, screen } from '@testing-library/react-native';

import { KV_KEYS, kv } from '@/core/storage';
import { images } from '@/shared/assets/images';
import { AppBrandLogo } from '@/shared/components';
import { useAppearance } from '@/shared/theme';

import { renderWithApp } from '../helpers/render';

jest.mock('@/core/log');
jest.mock('@/shared/assets/images', () => ({
  images: { logo: 1, logoDark: 2, splash: 3, splashDark: 4 },
}));

const REMOTE = 'https://cdn.example.com/logo.png';

let setAppearance: ReturnType<typeof useAppearance>['setAppearance'];
const Logo = ({ uri }: { uri?: string }) => {
  const appearance = useAppearance();
  useEffect(() => {
    setAppearance = appearance.setAppearance;
  });
  return <AppBrandLogo uri={uri} label="Brand" />;
};
const source = () => screen.getByLabelText('Brand').props.source;

beforeEach(() => {
  jest.spyOn(Image, 'getSize').mockImplementation(() => undefined as never);
  kv.setString(KV_KEYS.appearance, 'light');
});
afterEach(() => kv.remove(KV_KEYS.appearance));

it('follows the app theme, and switches at once', async () => {
  await renderWithApp(<Logo />);
  expect(source()).toBe(images.logo);

  await act(async () => setAppearance('dark'));
  expect(source()).toBe(images.logoDark);

  await act(async () => setAppearance('light'));
  expect(source()).toBe(images.logo);
});

it('a remote logo that fails falls back to the local one for the current theme', async () => {
  await renderWithApp(<Logo uri={REMOTE} />);
  expect(source()).toEqual({ uri: REMOTE });

  await act(async () => setAppearance('dark'));
  expect(source()).toEqual({ uri: REMOTE });

  await act(async () => {
    await fireEvent(screen.getByLabelText('Brand'), 'error');
  });
  expect(source()).toBe(images.logoDark);

  await act(async () => setAppearance('light'));
  expect(source()).toBe(images.logo);
});
