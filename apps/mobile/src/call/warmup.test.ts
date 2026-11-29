import { expect, it, vi } from 'vitest';

vi.mock('./livekit-transport', () => ({ prepareLiveKit: vi.fn() }));
vi.mock('@/config/env', () => ({ mobileEnv: { ok: false, issues: [] } }));
vi.mock('@/servers/active', () => ({
  activeServerUrl: () => 'https://api.example',
  downloadsServerUrl: () => 'https://api.example',
}));

import { createCallWarmup } from './warmup';

it('prepares the LiveKit connection at most once a minute', () => {
  let now = 0;
  const prepare = vi.fn(() => Promise.resolve());
  const warm = createCallWarmup({ url: () => 'wss://lk.example', prepare, now: () => now });
  warm();
  warm();
  now = 59_999;
  warm();
  expect(prepare).toHaveBeenCalledTimes(1);
  now = 60_000;
  warm();
  expect(prepare).toHaveBeenCalledTimes(2);
  expect(prepare).toHaveBeenCalledWith('wss://lk.example');
});

it('does nothing without an address (self-hosted or unset)', () => {
  const prepare = vi.fn(() => Promise.resolve());
  createCallWarmup({ url: () => undefined, prepare, now: () => 0 })();
  expect(prepare).not.toHaveBeenCalled();
});

it('swallows a failing prepare and tries again on the next press', async () => {
  let now = 0;
  const prepare = vi.fn(() => Promise.reject(new Error('dns')));
  const warm = createCallWarmup({ url: () => 'wss://lk.example', prepare, now: () => now });
  expect(() => warm()).not.toThrow();
  await Promise.resolve();
  await Promise.resolve();
  now = 1_000;
  warm();
  expect(prepare).toHaveBeenCalledTimes(2);
});

it('survives a prepare that throws synchronously', () => {
  const warm = createCallWarmup({
    url: () => 'wss://lk.example',
    prepare: () => {
      throw new Error('boom');
    },
    now: () => 0,
  });
  expect(() => warm()).not.toThrow();
});
