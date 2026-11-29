import { beforeEach, expect, it, vi } from 'vitest';

// The hook is run as a plain function: React's hooks are replaced so no renderer is needed.
const h = vi.hoisted(() => ({
  setRing: vi.fn(),
  setMicrophone: vi.fn(),
  states: [] as unknown[],
  calls: 0,
  cleanups: [] as (() => void)[],
  status: vi.fn(),
  request: vi.fn(),
  prompt: vi.fn(),
  allow: vi.fn(),
  openNotificationSettings: vi.fn(),
  permissions: vi.fn(),
}));

vi.mock('react', () => ({
  useState: (initial: unknown) => {
    const setter = h.calls++ === 0 ? h.setRing : h.setMicrophone;
    return [typeof initial === 'function' ? (initial as () => unknown)() : initial, setter];
  },
  useRef: (value: unknown) => ({ current: value }),
  useCallback: (fn: unknown) => fn,
  useEffect: (fn: () => (() => void) | void) => {
    const cleanup = fn();
    if (cleanup) h.cleanups.push(cleanup);
  },
}));
vi.mock('react-native', () => ({
  AppState: { addEventListener: () => ({ remove: vi.fn() }) },
  Linking: { openSettings: vi.fn() },
  Platform: { OS: 'android', constants: {} },
}));
vi.mock('@/platform/microphone', () => ({
  microphonePermission: { status: h.status, request: h.request, prompt: h.prompt },
}));
vi.mock('@/platform/ring', () => ({
  ringPlatform: {
    supported: true,
    permissions: h.permissions,
    openNotificationSettings: h.openNotificationSettings,
  },
}));
vi.mock('./service', () => ({ allowNotifications: h.allow }));

import { useReadiness } from './use-readiness';

const flush = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

beforeEach(() => {
  h.calls = 0;
  h.cleanups.length = 0;
  h.setRing.mockReset();
  h.setMicrophone.mockReset();
  h.status.mockReset().mockResolvedValue('granted');
  h.request.mockReset().mockResolvedValue('granted');
  h.prompt.mockReset().mockResolvedValue('granted');
  h.allow.mockReset().mockResolvedValue(true);
  h.openNotificationSettings.mockReset();
  h.permissions.mockReset().mockReturnValue({ notifications: false });
});

it('keeps the previous microphone state when status() rejects, but re-reads ring permissions', async () => {
  h.status.mockRejectedValue(new Error('native'));
  useReadiness();
  await flush();
  expect(h.setMicrophone).not.toHaveBeenCalled();
  expect(h.setRing).toHaveBeenCalledTimes(1);
});

it('sets both states when status() resolves', async () => {
  useReadiness();
  await flush();
  expect(h.setMicrophone).toHaveBeenCalledWith('granted');
});

it('does not set state after unmount', async () => {
  useReadiness();
  h.setRing.mockClear();
  h.cleanups.forEach((cleanup) => cleanup());
  await flush();
  expect(h.setMicrophone).not.toHaveBeenCalled();
  expect(h.setRing).not.toHaveBeenCalled();
});

it('fix() swallows a rejecting platform call and still refreshes', async () => {
  const readiness = useReadiness();
  await flush();
  h.setMicrophone.mockClear();
  h.prompt.mockRejectedValue(new Error('denied'));
  await expect(readiness.fix('microphone')).resolves.toBeUndefined();
  await flush();
  expect(h.status).toHaveBeenCalledTimes(2);
  expect(h.setMicrophone).toHaveBeenCalledWith('granted');
});

it('uses the up-front prompt when the platform has one', async () => {
  const readiness = useReadiness();
  await flush();
  await readiness.fix('microphone');
  expect(h.prompt).toHaveBeenCalledTimes(1);
  expect(h.request).not.toHaveBeenCalled();
});
