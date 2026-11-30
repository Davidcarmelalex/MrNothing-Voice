import { describe, expect, it, vi } from 'vitest';

import { createSplashHandoff, SPLASH_FADE_MS } from './splash';

function handoff(reducedMotion = false) {
  const calls: string[] = [];
  const hide = vi.fn(() => calls.push('hide'));
  const setOptions = vi.fn(() => calls.push('options'));
  return {
    calls,
    hide,
    setOptions,
    h: createSplashHandoff({ hide, setOptions, reducedMotion: () => reducedMotion }),
  };
}

describe('createSplashHandoff', () => {
  it('does not hide the splash before ready', () => {
    const { hide } = handoff();
    expect(hide).not.toHaveBeenCalled();
  });

  it('hides once, after setting the fade, and a second ready does nothing', () => {
    const { h, hide, setOptions, calls } = handoff();
    h.ready();
    h.ready();
    expect(hide).toHaveBeenCalledTimes(1);
    expect(setOptions).toHaveBeenCalledTimes(1);
    expect(setOptions).toHaveBeenCalledWith({ duration: SPLASH_FADE_MS, fade: true });
    expect(calls).toEqual(['options', 'hide']);
  });

  it('with reduced motion the splash goes at once, with no fade', () => {
    const { h, setOptions } = handoff(true);
    h.ready();
    expect(setOptions).toHaveBeenCalledWith({ duration: 0, fade: false });
  });
});
