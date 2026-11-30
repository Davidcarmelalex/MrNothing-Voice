import { ringPlatform } from '@/platform/ring';
import { secureStore } from '@/platform/secure-store';

import { NOTHING_SEEN, parseMissedSeen, seeAgent, seeAll, type MissedSeen } from './missed-store';
import type { HistoryEntry } from './protocol';

const SEEN_KEY = 'twring.missed_seen';
const LEGACY_KEY = 'cord.missed_calls_seen_at';

let snapshot: { entries: readonly HistoryEntry[]; seen: MissedSeen } = {
  entries: [],
  seen: NOTHING_SEEN,
};
let loaded: Promise<MissedSeen> | undefined;
const listeners = new Set<() => void>();

function publish(next: Partial<typeof snapshot>) {
  snapshot = { ...snapshot, ...next };
  listeners.forEach((listener) => listener());
}

function save(seen: MissedSeen) {
  void secureStore.setItemAsync(SEEN_KEY, JSON.stringify(seen)).catch(() => undefined);
}

export function missedSnapshot() {
  return snapshot;
}

export function subscribeMissed(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Read once per app process; later reads use the shared copy. */
export function loadMissedSeen(): Promise<MissedSeen> {
  loaded ??= Promise.all([
    secureStore.getItemAsync(SEEN_KEY).catch(() => null),
    secureStore.getItemAsync(LEGACY_KEY).catch(() => null),
  ]).then(([stored, legacy]) => {
    const seen = parseMissedSeen(stored, legacy);
    publish({ seen });
    return seen;
  });
  return loaded;
}

/** The latest history, from whichever screen loaded it. */
export function setMissedEntries(entries: readonly HistoryEntry[]): void {
  publish({ entries });
}

/** Opening one agent sees only that agent's missed calls (spec 5.6). */
export function markAgentMissedSeen(agentId: string, now = new Date()): void {
  const seen = seeAgent(snapshot.seen, agentId, now.getTime());
  publish({ seen });
  save(seen);
}

/** Recents is in front: every missed call so far is seen, and their notifications go. */
export async function markMissedSeen(now = new Date()): Promise<void> {
  await loadMissedSeen();
  ringPlatform.clearMissedCalls();
  const seen = seeAll(snapshot.seen, now.getTime());
  publish({ seen });
  save(seen);
}

/** Test only. */
export function resetMissedSeenForTests(): void {
  snapshot = { entries: [], seen: NOTHING_SEEN };
  loaded = undefined;
  listeners.clear();
}
