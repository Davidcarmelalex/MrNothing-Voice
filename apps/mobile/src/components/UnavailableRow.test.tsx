import { Children, isValidElement, type ReactElement, type ReactNode } from 'react';
import { expect, it, vi } from 'vitest';

vi.mock('react-native', () => ({
  StyleSheet: { create: (s: unknown) => s, hairlineWidth: 1 },
  View: 'View',
  Text: 'Text',
  Pressable: 'Pressable',
}));
vi.mock('@/theme/fonts', () => ({ font: { body: 'body' } }));
vi.mock('@/theme/tokens', () => ({
  space: new Proxy({}, { get: () => 0 }),
  type: new Proxy({}, { get: () => ({ fontSize: 0 }) }),
  usePalette: () => ({ textPrimary: 'p', textSecondary: 's', textTertiary: 't', border: 'b' }),
}));

import { UnavailableRow } from './UnavailableRow';

type El = ReactElement<Record<string, unknown> & { children?: ReactNode }>;
const kids = (el: El) => Children.toArray(el.props.children).filter(isValidElement) as El[];

it('keeps the label, says it is unavailable and retries with a 48 pt labelled button', () => {
  const onRetry = vi.fn();
  const row = UnavailableRow({ label: "Today's calling", onRetry }) as El;
  const [text, button] = kids(row);
  const lines = kids(text).map((k) => k.props.children);
  expect(lines).toEqual(["Today's calling", 'Unavailable right now']);
  expect(button.props).toMatchObject({
    accessibilityRole: 'button',
    accessibilityLabel: "Try again: Today's calling",
  });
  (button.props.onPress as () => void)();
  expect(onRetry).toHaveBeenCalledTimes(1);
  const style = (button.props.style as (s: { pressed: boolean }) => unknown[])({ pressed: false });
  expect(style[0]).toMatchObject({ minHeight: 48, minWidth: 48 });
});

it('is never red', () => {
  const row = UnavailableRow({ label: 'Language you speak', onRetry: vi.fn() }) as El;
  expect(JSON.stringify(row)).not.toContain('danger');
});
