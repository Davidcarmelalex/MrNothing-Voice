import type { Agent } from '@twring/contracts';
import * as QuickActions from 'expo-quick-actions';

import { addBeforeSignOut } from '@/auth';
import type { HistoryEntry } from '@/ring/protocol';
import { recentCallTargets, shortcutsKey, type ShortcutTarget } from '@/shortcuts/recent-targets';

/** Long-press shortcuts on the app icon: Android dynamic shortcuts, iOS Home Screen Quick Actions. */
export interface ShortcutsPlatform {
  setRecent(targets: readonly ShortcutTarget[]): void;
  /** Removes every shortcut (sign-out, account switch). */
  clear(): void;
}

let lastKey: string | undefined;

export const shortcuts: ShortcutsPlatform = {
  setRecent(targets) {
    const key = shortcutsKey(targets);
    if (key === lastKey) return;
    lastKey = key;
    QuickActions.setItems(
      targets.map((target) => ({
        id: target.agentId,
        title: target.name,
        subtitle: 'Call',
        params: { href: `/shortcut?agentId=${target.agentId}` },
      })),
    ).catch(() => {
      lastKey = undefined;
    });
  },
  clear() {
    lastKey = undefined;
    QuickActions.setItems([]).catch(() => undefined);
  },
};

// The next account on a shared phone must not see this one's agent names on the icon.
addBeforeSignOut(() => {
  shortcuts.clear();
  return Promise.resolve();
});

/** Clears the shortcuts when the signed-in account changes (not on the first sign-in). */
export function clearShortcutsOnAccountChange(
  previous: string | undefined,
  next: string | undefined,
): void {
  if (previous !== undefined && previous !== next) shortcuts.clear();
}

export function publishRecentShortcuts(
  entries: readonly HistoryEntry[],
  agents: readonly Agent[],
): void {
  shortcuts.setRecent(recentCallTargets(entries, agents));
}
