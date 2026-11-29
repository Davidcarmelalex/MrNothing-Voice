import { Children, isValidElement, type ReactElement, type ReactNode } from 'react';
import { expect, it, vi } from 'vitest';

vi.mock('react-native', () => ({
  StyleSheet: { create: (s: unknown) => s },
  View: 'View',
  Text: 'Text',
}));
vi.mock('@/theme/tokens', () => ({
  space: new Proxy({}, { get: () => 0 }),
  type: new Proxy({}, { get: () => ({ fontSize: 0 }) }),
  usePalette: () => ({ background: 'bg', textSecondary: 's' }),
}));
vi.mock('./Brand', () => ({ TwringLockup: 'TwringLockup' }));

import { StartupWait } from './StartupWait';

type El = ReactElement<Record<string, unknown> & { children?: ReactNode }>;
const all = (node: ReactNode): El[] =>
  Children.toArray(node).flatMap((c) =>
    isValidElement(c) ? [c as El, ...all((c as El).props.children)] : [],
  );

it('says it is still connecting, politely, for screen readers', () => {
  const nodes = all(StartupWait());
  const line = nodes.find((n) => n.props.children === 'Still connecting...');
  expect(line?.props.accessibilityLiveRegion).toBe('polite');
});
