import type * as React from 'react';
import { expect, it, vi } from 'vitest';

let styleFactory: (() => unknown) | undefined;
vi.mock('react-native', () => ({
  StyleSheet: { create: (styles: unknown) => styles },
  Pressable: 'Pressable',
}));
vi.mock('react-native-reanimated', () => ({
  default: { View: 'AnimatedView' },
  useAnimatedStyle: (factory: () => unknown) => {
    styleFactory = factory;
    return {};
  },
  useReducedMotion: () => false,
  useSharedValue: (initial: number) => ({ value: initial }),
  withTiming: (to: number) => to,
}));
vi.mock('react', async (importOriginal) => ({
  ...(await importOriginal<typeof React>()),
  useEffect: () => undefined,
}));
vi.mock('@/theme/tokens', () => ({
  radius: { pill: 0 },
  callPalette: { textPrimary: 'p' },
  usePalette: () => ({ accent: 'a', borderStrong: 'b' }),
}));

import { Toggle } from './Toggle';

it('animates the knob with a transform, not a layout prop', () => {
  Toggle({ value: true, onValueChange: () => undefined, accessibilityLabel: 'x' });
  expect(styleFactory?.()).toEqual({ transform: [{ translateX: 18 }] });
});
