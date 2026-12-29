import { maxSplashWidth, splashFitProblem } from '../../scripts/lib/splash-circle';

const WIDE = { width: 1600, height: 458 };

describe('splash image and the Android 12+ circle', () => {
  it('finds the widest width whose corners stay inside the 192dp circle', () => {
    expect(maxSplashWidth(WIDE)).toBe(184);
    expect(maxSplashWidth({ width: 512, height: 512 })).toBe(135);
  });

  it('accepts an image up to that width', () => {
    expect(splashFitProblem('splash.png', WIDE, 176)).toBeNull();
    expect(splashFitProblem('splash.png', WIDE, 184)).toBeNull();
  });

  it('names the file and the largest width allowed when it does not fit', () => {
    const problem = splashFitProblem('splash.png', WIDE, 185);
    expect(problem).toContain('brand/assets/splash.png');
    expect(problem).toContain('the largest width that fits is 184');
  });
});
