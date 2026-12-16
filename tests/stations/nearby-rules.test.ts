import { initial } from '@/features/stations/utils/nearby';

it('the logo placeholder is the first letter or digit', () => {
  expect(initial('Demo Charging Station')).toBe('D');
  expect(initial('  (4e8a75) Laxmi')).toBe('4');
  expect(initial('')).toBe('');
});
