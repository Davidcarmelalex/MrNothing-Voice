import { Children, isValidElement, type ReactElement, type ReactNode } from 'react';
import type * as ReactModule from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  state: [] as unknown[],
  cursor: 0,
  agent: { id: 'a1', name: 'Home agent', can_edit: true },
  permission: { granted: true, canAskAgain: true },
  launched: false,
  openSettings: vi.fn(),
  goBack: vi.fn(),
  guard: { active: false, attempt: undefined as undefined | (() => void) },
}));

vi.mock('react', async (importOriginal) => {
  const actual = await importOriginal<typeof ReactModule>();
  return {
    ...actual,
    useCallback: (fn: unknown) => fn,
    useState: (initial: unknown) => {
      const slot = mocks.cursor++;
      if (!(slot in mocks.state)) mocks.state[slot] = initial;
      return [
        mocks.state[slot],
        (next: unknown) => {
          mocks.state[slot] = next;
        },
      ];
    },
  };
});
vi.mock('react-native', () => ({
  StyleSheet: { create: (styles: unknown) => styles },
  Text: 'Text',
  View: 'View',
  Image: 'Image',
  ActivityIndicator: 'ActivityIndicator',
  Linking: { openSettings: () => void mocks.openSettings() },
}));
vi.mock('expo-router', () => ({ useLocalSearchParams: () => ({ id: 'a1' }) }));
vi.mock('expo-file-system', () => ({ File: class {} }));
vi.mock('expo-image-manipulator', () => ({}));
vi.mock('expo-image-picker', () => ({
  getMediaLibraryPermissionsAsync: () => Promise.resolve(mocks.permission),
  requestMediaLibraryPermissionsAsync: () => Promise.resolve(mocks.permission),
  launchImageLibraryAsync: () => {
    mocks.launched = true;
    return Promise.resolve({ canceled: true });
  },
}));
vi.mock('@/agents/shared', () => import('./shared'));
vi.mock('@/api', () => ({ apiErrorCopy: () => ({ message: 'copy' }), twringApi: () => undefined }));
vi.mock('@/hooks/useResource', () => ({
  useResource: () => ({ data: mocks.agent, error: undefined, reload: () => undefined }),
}));
vi.mock('@/hooks/useLeaveGuard', () => ({
  useLeaveGuard: (active: boolean, onAttempt: () => void) => {
    mocks.guard = { active, attempt: onAttempt };
    return (leave: () => void) => leave();
  },
}));
vi.mock('@/theme/tokens', () => ({
  usePalette: () => ({}),
  space: { xs: 1, sm: 1, md: 1, lg: 1 },
  radius: { pill: 1 },
  type: new Proxy({}, { get: (): object => ({}) }),
}));
vi.mock('@/components/Avatar', () => ({ Avatar: 'Avatar' }));
vi.mock('@/components/ConfirmSheet', () => ({ ConfirmSheet: 'ConfirmSheet' }));
vi.mock('@/components/ErrorNotice', () => ({ ErrorNotice: 'ErrorNotice' }));
vi.mock('@/components/Field', () => ({ Field: 'Field' }));
vi.mock('@/components/GhostButton', () => ({ GhostButton: 'GhostButton' }));
vi.mock('@/components/PrimaryButton', () => ({ PrimaryButton: 'PrimaryButton' }));
vi.mock('@/components/Screen', () => ({ Screen: 'Screen', goBack: () => void mocks.goBack() }));

import EditAgentScreen, { PHOTOS_DENIED_COPY } from '../app/agents/[id]/edit';

type Props = Record<string, unknown> & { children?: ReactNode; footer?: ReactNode };
function elements(node: ReactNode): ReactElement<Props>[] {
  if (!isValidElement(node)) return [];
  const element = node as ReactElement<Props>;
  return [
    element,
    ...Children.toArray(element.props.children).flatMap(elements),
    ...elements(element.props.footer),
  ];
}
function render(): ReactElement<Props> {
  mocks.cursor = 0;
  return EditAgentScreen();
}
const byLabel = (tree: ReactElement, label: string) =>
  elements(tree).find((e) => e.props.label === label);

beforeEach(() => {
  mocks.state = [];
  mocks.permission = { granted: true, canAskAgain: true };
  mocks.launched = false;
  mocks.openSettings.mockClear();
  mocks.goBack.mockClear();
});

describe('Edit agent', () => {
  it('goes straight back when nothing changed', () => {
    const tree = render();
    expect(mocks.guard.active).toBe(false);
    (tree.props.back as () => void)();
    expect(mocks.goBack).toHaveBeenCalledOnce();
  });

  it('asks before discarding a changed name, from the header and from hardware Back', () => {
    // useState slots: name, photo, saving, photosDenied, discarding, error.
    mocks.state = ['New name'];
    const tree = render();
    expect(mocks.guard.active).toBe(true);
    (tree.props.back as () => void)();
    expect(mocks.goBack).not.toHaveBeenCalled();
    expect(mocks.state[4]).toBe(true);
    mocks.state[4] = false;
    mocks.guard.attempt?.();
    expect(mocks.state[4]).toBe(true);

    const sheet = elements(render()).find((e) => e.type === 'ConfirmSheet');
    expect(sheet?.props).toMatchObject({
      visible: true,
      title: 'Discard changes?',
      confirmLabel: 'Discard',
      cancelLabel: 'Keep editing',
    });
    (sheet?.props.onConfirm as () => void)();
    expect(mocks.goBack).toHaveBeenCalledOnce();
  });

  it('does not open the picker when photos are denied for good, and offers Settings', async () => {
    mocks.permission = { granted: false, canAskAgain: false };
    await (byLabel(render(), 'Change photo')?.props.onPress as () => Promise<void>)();
    expect(mocks.launched).toBe(false);
    expect(mocks.state[3]).toBe(true);
    const tree = render();
    expect(JSON.stringify(tree)).toContain(PHOTOS_DENIED_COPY);
    expect(PHOTOS_DENIED_COPY).toBe(
      "Twring can't open your photos. Allow photo access in Settings.",
    );
    (byLabel(tree, 'Open settings')?.props.onPress as () => void)();
    expect(mocks.openSettings).toHaveBeenCalledOnce();
  });

  it('opens the picker when photos are allowed', async () => {
    await (byLabel(render(), 'Change photo')?.props.onPress as () => Promise<void>)();
    expect(mocks.launched).toBe(true);
  });
});
