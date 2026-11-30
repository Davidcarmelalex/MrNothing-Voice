import type { Agent } from '@twring/contracts';
import * as QuickActions from 'expo-quick-actions';

import type { HistoryEntry } from '@/ring/protocol';
import { recentCallTargets, shortcutsKey, type ShortcutTarget } from '@/shortcuts/recent-targets';

/** Long-press shortcuts on the app icon: Android dynamic shortcuts, iOS Home Screen Quick Actions. */
export interface ShortcutsPlatform {
  setRecent(targets: readonly ShortcutTarget[]): void;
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
};

export function publishRecentShortcuts(
  entries: readonly HistoryEntry[],
  agents: readonly Agent[],
): void {
  shortcuts.setRecent(recentCallTargets(entries, agents));
}
