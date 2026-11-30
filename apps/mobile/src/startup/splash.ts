/** How the native splash leaves once the first real screen has laid out (spec 5.1). */
export const SPLASH_FADE_MS = 200;

export interface SplashOptions {
  duration: number;
  fade: boolean;
}

export interface SplashHandoff {
  /** The first real screen has laid out. Hides the splash the first time; later calls do nothing. */
  ready(): void;
}

/**
 * One handoff from the native splash to the first screen. The splash is hidden exactly once, and
 * only after `ready`, so it never leaves before a screen is drawn under it. With reduced motion
 * it goes at once: a zero duration, since Android always animates the exit and ignores `fade`.
 */
export function createSplashHandoff(deps: {
  hide: () => void;
  setOptions: (options: SplashOptions) => void;
  reducedMotion: () => boolean;
}): SplashHandoff {
  let done = false;
  return {
    ready() {
      if (done) return;
      done = true;
      const still = deps.reducedMotion();
      deps.setOptions(
        still ? { duration: 0, fade: false } : { duration: SPLASH_FADE_MS, fade: true },
      );
      deps.hide();
    },
  };
}

/** The native splash logo width in points; app.config.ts `imageWidth` must stay the same. */
export const SPLASH_IMAGE_WIDTH = 76;
