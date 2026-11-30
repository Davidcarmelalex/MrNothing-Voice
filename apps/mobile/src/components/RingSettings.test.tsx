import { Children, createElement, isValidElement, type ReactElement, type ReactNode } from 'react';
import type * as ReactModule from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  state: [] as unknown[],
  cursor: 0,
  supported: true,
  push: vi.fn(),
  start: vi.fn(),
  rows: [] as unknown[],
  testState: ((): unknown => ({ kind: 'idle' }))(),
}));

vi.mock('react', async (importOriginal) => {
  const actual = await importOriginal<typeof ReactModule>();
  return {
    ...actual,
    useEffect: () => undefined,
    useRef: (initial: unknown) => {
      const slot = mocks.cursor++;
      if (!(slot in mocks.state)) mocks.state[slot] = { current: initial };
      return mocks.state[slot];
    },
    useState: (initial: unknown) => {
      const slot = mocks.cursor++;
      if (!(slot in mocks.state)) mocks.state[slot] = initial;
      return [mocks.state[slot], () => undefined];
    },
  };
});
vi.mock('react-native', () => ({
  StyleSheet: { create: (styles: unknown) => styles, hairlineWidth: 1 },
  Text: 'Text',
  View: 'View',
  ActivityIndicator: 'ActivityIndicator',
}));
vi.mock('expo-router', () => ({ router: { push: mocks.push } }));
vi.mock('@/api', () => ({
  apiErrorCopy: () => ({ message: '', retryable: false }),
  twringApi: () => undefined,
}));
vi.mock('@/components/Choice', () => ({ Choice: 'Choice' }));
vi.mock('@/components/ErrorNotice', () => ({ ErrorNotice: 'ErrorNotice' }));
vi.mock('@/components/NoticeLine', () => ({ NoticeLine: 'NoticeLine' }));
vi.mock('@/components/SettingsGroup', () => ({
  SettingsGroup: 'SettingsGroup',
  SettingsRow: 'SettingsRow',
}));
vi.mock('@/components/Sheet', () => ({ Sheet: 'Sheet' }));
vi.mock('@/components/TimePickerSheet', () => ({ TimePickerSheet: 'TimePickerSheet' }));
vi.mock('@/components/Toggle', () => ({ Toggle: 'Toggle' }));
vi.mock('@/components/UnavailableRow', () => ({ UnavailableRow: 'UnavailableRow' }));
vi.mock('@/hooks/foreground', () => ({ useFocusRefresh: () => undefined }));
vi.mock('@/platform/ring', () => ({
  ringPlatform: {
    get supported() {
      return mocks.supported;
    },
  },
}));
vi.mock('@/ring/readiness', () => import('../ring/readiness'));
vi.mock('@/ring/test-ring', () => import('../ring/test-ring'));
vi.mock('@/ring/use-readiness', () => ({
  useReadiness: () => ({ rows: mocks.rows, fix: vi.fn() }),
}));
vi.mock('@/ring/use-test-ring', () => ({
  useTestRing: () => ({ state: mocks.testState, start: mocks.start }),
}));
vi.mock('@/ring/settings', () => import('../ring/settings'));
vi.mock('@/theme/tokens', () => ({
  space: new Proxy({}, { get: () => 0 }),
  type: new Proxy({}, { get: () => ({}) }),
  usePalette: () => ({}),
}));

import { RingSettings } from './RingSettings';

type Props = Record<string, unknown> & { children?: ReactNode };
function elements(node: ReactNode): ReactElement<Props>[] {
  if (!isValidElement(node)) return [];
  const element = node as ReactElement<Props>;
  return [element, ...Children.toArray(element.props.children).flatMap(elements)];
}
function render(options: { footer?: ReactNode } = {}) {
  mocks.cursor = 0;
  return RingSettings({ chatsAvailable: false, ...options }) as ReactElement<Props> | null;
}
const rowLabels = () =>
  elements(render())
    .filter((element) => element.type === 'SettingsRow')
    .map((element) => element.props.label);
const row = (label: string) =>
  elements(render()).find(
    (element) => element.type === 'SettingsRow' && element.props.label === label,
  );

const needed = (done: boolean) => ({ done, optional: false });

beforeEach(() => {
  mocks.state = [];
  mocks.supported = true;
  mocks.push.mockReset();
  mocks.start.mockReset();
  mocks.rows = [needed(true), needed(true)];
  mocks.testState = { kind: 'idle' };
});

describe('Calls rows', () => {
  it('starts with Ready to ring then Send me a test ring', () => {
    expect(rowLabels()).toEqual(['Ready to ring', 'Send me a test ring']);
  });

  it('Ready to ring says All set, or how many things to fix, and opens the checklist', () => {
    expect(row('Ready to ring')!.props.value).toBe('All set');
    mocks.rows = [needed(false), needed(true), needed(false)];
    expect(row('Ready to ring')!.props.value).toBe('2 things to fix');
    (row('Ready to ring')!.props.onPress as () => void)();
    expect(mocks.push).toHaveBeenCalledWith('/settings/ready');
  });

  it('has none of the old ad-hoc permission rows', () => {
    mocks.rows = [needed(false)];
    const json = JSON.stringify(render());
    expect(json).not.toContain('Notifications are off');
    expect(json).not.toContain('Full-screen calls are off');
    expect(json).not.toContain('Let agents ring me');
  });

  it('the test ring sends once, and a tap while sending is ignored', () => {
    (row('Send me a test ring')!.props.onPress as () => void)();
    expect(mocks.start).toHaveBeenCalledTimes(1);
    mocks.testState = { kind: 'sending' };
    expect(row('Send me a test ring')!.props.value).toBe('Sending…');
    (row('Send me a test ring')!.props.onPress as () => void)();
    expect(mocks.start).toHaveBeenCalledTimes(1);
  });

  it('shows the test ring result as a neutral notice under the row', () => {
    mocks.testState = { kind: 'sent', hint: false };
    const notice = elements(render()).find((element) => element.type === 'NoticeLine');
    expect(notice?.props.tone).toBe('info');
    expect(notice?.props.text).toEqual(expect.any(String));
  });

  it('hides both ring rows where this phone cannot ring', () => {
    mocks.supported = false;
    expect(rowLabels()).toEqual([]);
  });

  it('keeps the footer, Todays calling, last', () => {
    const footer = createElement('Footer');
    const children = (render({ footer })!.props.children as ReactNode[]).filter(Boolean);
    expect(children[children.length - 1]).toBe(footer);
  });
});
