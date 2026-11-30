import { beforeEach, describe, expect, it, vi } from 'vitest';

const h = vi.hoisted(() => ({
  setItems: vi.fn((_items: unknown[]) => Promise.resolve()),
  hooks: [] as Array<() => Promise<void>>,
}));
vi.mock('expo-quick-actions', () => ({ setItems: h.setItems }));
vi.mock('@/auth', () => ({
  addBeforeSignOut: (hook: () => Promise<void>) => h.hooks.push(hook),
}));

vi.mock('@/shortcuts/recent-targets', () => ({
  recentCallTargets: () => [],
  shortcutsKey: (t: Array<{ agentId: string; name: string }>) =>
    t.map((x) => `${x.agentId}:${x.name}`).join('|'),
}));

import { clearShortcutsOnAccountChange, shortcuts } from './shortcuts';

beforeEach(() => h.setItems.mockClear());

describe('shortcuts clearing', () => {
  it('clear removes every item and lets the same list be set again', () => {
    shortcuts.setRecent([{ agentId: 'agt_a', name: 'A' }]);
    shortcuts.clear();
    shortcuts.setRecent([{ agentId: 'agt_a', name: 'A' }]);
    expect(h.setItems.mock.calls.map((c) => c[0].length)).toEqual([1, 0, 1]);
  });

  it('signing out clears them', async () => {
    expect(h.hooks).toHaveLength(1);
    await h.hooks[0]();
    expect(h.setItems).toHaveBeenCalledWith([]);
  });

  it('a changed account clears them; the first sign-in and the same account do not', () => {
    clearShortcutsOnAccountChange(undefined, 'u1');
    clearShortcutsOnAccountChange('u1', 'u1');
    expect(h.setItems).not.toHaveBeenCalled();
    clearShortcutsOnAccountChange('u1', 'u2');
    expect(h.setItems).toHaveBeenCalledWith([]);
  });
});
