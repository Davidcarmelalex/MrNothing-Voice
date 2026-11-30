import { useSyncExternalStore } from 'react';

import type { MeUsageResponse } from '@twring/contracts';

/**
 * What the phone knows about the built-in demo line. `unknown` (usage not loaded) is treated as
 * available: the server is the gate, and a refused call updates this so the Agents row is right.
 * Counts are absent when the server sent no demo block.
 */
export type DemoLineState =
  | 'unknown'
  | {
      enabled: boolean;
      callsUsed?: number;
      callsAllowed?: number;
      resetsAt?: Date;
    };

/** The demo line is switched off: its row and first-run choice are hidden. */
export function demoOff(state: DemoLineState): boolean {
  return state !== 'unknown' && !state.enabled;
}

/** Today's demo calls are used up. */
export function demoExhausted(state: DemoLineState): boolean {
  return (
    state !== 'unknown' &&
    state.enabled &&
    state.callsUsed !== undefined &&
    state.callsAllowed !== undefined &&
    state.callsUsed >= state.callsAllowed
  );
}

type UsageSource = { usage(signal?: AbortSignal): Promise<MeUsageResponse> };

export function createDemoLine() {
  let state: DemoLineState = 'unknown';
  const listeners = new Set<() => void>();
  const set = (next: DemoLineState) => {
    state = next;
    listeners.forEach((listener) => listener());
  };
  return {
    get state(): DemoLineState {
      return state;
    },
    subscribe(listener: () => void): () => void {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    /** Reads the usage `demo` block; a failed read keeps what is known. */
    async load(api: UsageSource, signal?: AbortSignal): Promise<void> {
      try {
        const usage = await api.usage(signal);
        if (signal?.aborted) return;
        set(
          usage.demo === undefined
            ? { enabled: true }
            : {
                enabled: usage.demo.enabled,
                callsUsed: usage.demo.calls_used,
                callsAllowed: usage.demo.calls_allowed,
                resetsAt: new Date(usage.demo.resets_at),
              },
        );
      } catch {
        // Offline or refused: the row stays as it was.
      }
    },
    /** A call was refused with `demo_unavailable`. */
    markUnavailable(): void {
      set({ enabled: false });
    },
    /** A call was refused with `demo_limit_reached`. */
    markExhausted(resetsAt: Date | undefined): void {
      const allowed = typeof state === 'string' ? undefined : state.callsAllowed;
      set({ enabled: true, callsUsed: allowed ?? 3, callsAllowed: allowed ?? 3, resetsAt });
    },
    /** Test seam. */
    reset(): void {
      set('unknown');
    },
  };
}

export const demoLine = createDemoLine();

export function useDemoLine(): DemoLineState {
  return useSyncExternalStore(
    (listener) => demoLine.subscribe(listener),
    () => demoLine.state,
  );
}
