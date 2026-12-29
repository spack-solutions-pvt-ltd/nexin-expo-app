// Android 12+ shows the splash image only inside a circle this wide (dp).
const ANDROID_SPLASH_CIRCLE = 192;

// The widest imageWidth whose corners still fit the circle.
export function maxSplashWidth(image: { width: number; height: number }): number {
  return Math.floor(ANDROID_SPLASH_CIRCLE / Math.hypot(1, image.height / image.width));
}

export function splashFitProblem(
  name: string,
  image: { width: number; height: number },
  imageWidth: number,
): string | null {
  const max = maxSplashWidth(image);
  if (imageWidth <= max) return null;
  return `brand/assets/${name} is cropped on Android 12+: splash.imageWidth is ${imageWidth}, the largest width that fits is ${max}`;
}
