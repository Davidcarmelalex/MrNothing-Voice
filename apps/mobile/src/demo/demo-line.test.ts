import type { MeUsageResponse } from '@twring/contracts';
import { describe, expect, it, vi } from 'vitest';

import { createDemoLine, demoExhausted, demoOff } from './demo-line';

const usage = (demo?: MeUsageResponse['demo']): MeUsageResponse => ({
  day: '2026-11-30',
  resets_at: '2026-12-01T00:00:00.000Z',
  call_seconds_used: 0,
  call_seconds_allowed: null,
  calls_used: 0,
  calls_allowed: null,
  ...(demo === undefined ? {} : { demo }),
});
const RESET = '2026-12-01T00:00:00.000Z';

describe('demo line store', () => {
  it('starts unknown, which counts as available', () => {
    const store = createDemoLine();
    expect(store.state).toBe('unknown');
    expect(demoOff(store.state)).toBe(false);
    expect(demoExhausted(store.state)).toBe(false);
  });

  it('reads the usage demo block', async () => {
    const store = createDemoLine();
    const listener = vi.fn();
    store.subscribe(listener);
    await store.load({
      usage: () =>
        Promise.resolve(
          usage({ enabled: true, calls_used: 1, calls_allowed: 3, resets_at: RESET }),
        ),
    });
    expect(store.state).toEqual({
      enabled: true,
      callsUsed: 1,
      callsAllowed: 3,
      resetsAt: new Date(RESET),
    });
    expect(demoExhausted(store.state)).toBe(false);
    expect(listener).toHaveBeenCalledOnce();
  });

  it('an absent block means enabled with an unknown count', async () => {
    const store = createDemoLine();
    await store.load({ usage: () => Promise.resolve(usage()) });
    expect(store.state).toEqual({ enabled: true });
    expect(demoOff(store.state)).toBe(false);
    expect(demoExhausted(store.state)).toBe(false);
  });

  it('reads off and used up', async () => {
    const store = createDemoLine();
    await store.load({
      usage: () =>
        Promise.resolve(
          usage({ enabled: false, calls_used: 0, calls_allowed: 3, resets_at: RESET }),
        ),
    });
    expect(demoOff(store.state)).toBe(true);
    await store.load({
      usage: () =>
        Promise.resolve(
          usage({ enabled: true, calls_used: 3, calls_allowed: 3, resets_at: RESET }),
        ),
    });
    expect(demoExhausted(store.state)).toBe(true);
  });

  it('keeps what it knew when the read fails or is aborted', async () => {
    const store = createDemoLine();
    store.markUnavailable();
    await store.load({ usage: () => Promise.reject(new Error('offline')) });
    expect(demoOff(store.state)).toBe(true);
    const controller = new AbortController();
    controller.abort();
    await store.load({ usage: () => Promise.resolve(usage()) }, controller.signal);
    expect(demoOff(store.state)).toBe(true);
  });

  it('a refused call flips the row', () => {
    const store = createDemoLine();
    const resetsAt = new Date(RESET);
    store.markExhausted(resetsAt);
    expect(demoExhausted(store.state)).toBe(true);
    expect(store.state).toMatchObject({ resetsAt });
    store.markUnavailable();
    expect(demoOff(store.state)).toBe(true);
  });
});
