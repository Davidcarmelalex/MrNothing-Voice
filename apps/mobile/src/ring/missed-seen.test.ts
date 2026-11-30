import { beforeEach, describe, expect, it, vi } from 'vitest';

const store = new Map<string, string>();
let gate: Promise<void> = Promise.resolve();

vi.mock('@/platform/secure-store', () => ({
  secureStore: {
    getItemAsync: async (key: string) => {
      await gate;
      return store.get(key) ?? null;
    },
    setItemAsync: (key: string, value: string) => {
      store.set(key, value);
      return Promise.resolve();
    },
    deleteItemAsync: (key: string) => {
      store.delete(key);
      return Promise.resolve();
    },
  },
}));
vi.mock('@/platform/ring', () => ({ ringPlatform: { clearMissedCalls: vi.fn() } }));

import {
  forgetMissedSeen,
  loadMissedSeen,
  markAgentMissedSeen,
  missedSnapshot,
  resetMissedSeenForTests,
} from './missed-seen';

beforeEach(() => {
  store.clear();
  gate = Promise.resolve();
  resetMissedSeenForTests();
});

describe('missed seen storage', () => {
  it('a mark made before the load resolves keeps the stored record', async () => {
    store.set('twring.missed_seen', JSON.stringify({ all: 500, agents: { agt_x: 7 } }));
    let open!: () => void;
    gate = new Promise<void>((resolve) => (open = resolve));
    const marking = markAgentMissedSeen('agt_a', new Date(900));
    open();
    await marking;
    expect(missedSnapshot().seen).toEqual({ all: 500, agents: { agt_x: 7, agt_a: 900 } });
    expect(JSON.parse(store.get('twring.missed_seen') ?? '')).toEqual(missedSnapshot().seen);
  });

  it('the old single timestamp survives a first mark', async () => {
    store.set('cord.missed_calls_seen_at', '400');
    await markAgentMissedSeen('agt_a', new Date(900));
    expect(missedSnapshot().seen.all).toBe(400);
  });

  it('sign-out clears the marks and the stored record, even for a read in flight', async () => {
    store.set('twring.missed_seen', JSON.stringify({ all: 500, agents: {} }));
    let open!: () => void;
    gate = new Promise<void>((resolve) => (open = resolve));
    const pending = loadMissedSeen();
    await forgetMissedSeen();
    open();
    await pending;
    expect(missedSnapshot().seen).toEqual({ agents: {} });
    expect(store.size).toBe(0);
  });
});
