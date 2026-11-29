import { isValidElement, type ReactElement } from 'react';
import { expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  insets: { top: 0, bottom: 0, left: 0, right: 0 },
  os: 'android' as 'android' | 'ios',
  statusBar: 24 as number | undefined,
}));

vi.mock('react-native', () => ({
  StyleSheet: { create: (s: unknown) => s, hairlineWidth: 1 },
  View: 'View',
  Text: 'Text',
  ScrollView: 'ScrollView',
  KeyboardAvoidingView: 'KeyboardAvoidingView',
  RefreshControl: 'RefreshControl',
  Platform: {
    get OS() {
      return mocks.os;
    },
  },
  StatusBar: {
    get currentHeight() {
      return mocks.statusBar;
    },
  },
}));
vi.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => mocks.insets }));
vi.mock('expo-router', () => ({
  router: { canGoBack: () => false, back: vi.fn(), replace: vi.fn() },
}));
vi.mock('@/call/on-call', () => ({ useOnCall: () => ({ active: false }) }));
vi.mock('@/theme/tokens', () => ({
  type: new Proxy({}, { get: () => ({ fontSize: 0 }) }),
  usePalette: () => ({ background: 'bg', textPrimary: 'primary' }),
}));
vi.mock('./Brand', () => ({ TwringLockup: () => null }));
vi.mock('./IconButton', () => ({ IconButton: () => null }));
vi.mock('./OnCallChip', () => ({ OnCallChip: () => null }));

import { Screen } from './Screen';

function rootPadding(): Record<string, unknown> {
  const root = Screen({ children: null }) as ReactElement<{ style: unknown[]; testID: string }>;
  expect(isValidElement(root)).toBe(true);
  expect(root.props.testID).toBe('screen');
  return Object.assign({}, ...(root.props.style as object[]).flat()) as Record<string, unknown>;
}

it('pads below the Android status bar when the provider reports no top inset (#248)', () => {
  mocks.os = 'android';
  mocks.insets = { top: 0, bottom: 0, left: 0, right: 0 };
  mocks.statusBar = 24;
  expect(rootPadding()).toMatchObject({ paddingTop: 24, paddingBottom: 0 });
});

it('uses the larger of the inset and the status bar', () => {
  mocks.os = 'android';
  mocks.insets = { top: 32, bottom: 16, left: 0, right: 0 };
  mocks.statusBar = 24;
  expect(rootPadding()).toMatchObject({ paddingTop: 32, paddingBottom: 16 });
});

it('ignores the status bar height on iOS', () => {
  mocks.os = 'ios';
  mocks.insets = { top: 47, bottom: 34, left: 0, right: 0 };
  mocks.statusBar = 99;
  expect(rootPadding()).toMatchObject({ paddingTop: 47, paddingBottom: 34 });
});
