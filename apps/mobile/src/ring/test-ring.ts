import { TEST_RINGS_PER_DAY } from '@twring/contracts';

import { ApiError, apiErrorCopy, type ErrorCopy } from '@/api';

export type TestRingState =
  | { kind: 'idle' }
  | { kind: 'sending' }
  | { kind: 'sent'; hint: boolean }
  | { kind: 'failed'; copy: ErrorCopy };

/** After this long, a short line says where to look if the phone did not ring. */
export const TEST_RING_HINT_AFTER_MS = 20_000;

export const TEST_RING_COPY = {
  button: 'Send me a test ring',
  sending: 'Sending…',
  sent: 'Ringing in 5 seconds. You can lock your phone.',
  hint: 'No ring? Check Settings > Calls.',
} as const;

const refusal = (message: string): ErrorCopy => ({ message, retryable: false });

/** The test ring's own words for each refusal; anything else reads like any other request. */
export function testRingErrorCopy(error: unknown): ErrorCopy {
  if (error instanceof ApiError && error.kind === 'http') {
    switch (error.code) {
      case 'rate_limited':
        return refusal(`You've sent ${TEST_RINGS_PER_DAY} test rings today. Try again tomorrow.`);
      case 'owner_unavailable':
        return refusal("Do Not Disturb or quiet hours is on, so your phone won't ring.");
      case 'owner_busy':
        return refusal("You're on another call right now, so your phone won't ring.");
      case 'no_ring_phone':
        return refusal("This phone can't ring yet. Check Settings > Calls.");
      case 'ring_pending':
        return refusal('Your phone is already ringing for another call.');
      case 'service_unavailable':
        return {
          message: 'Test rings are unavailable right now. Try again in a minute.',
          retryable: true,
        };
      default:
        break;
    }
  }
  return apiErrorCopy(error);
}

/**
 * Send me a test ring (spec 5.5): one request at a time, then "ringing in 5 seconds", then a hint
 * after 20 s. Plain state with no React and an injected timer, so tests drive it directly.
 */
export function createTestRing(deps: {
  send(signal: AbortSignal): Promise<unknown>;
  setTimer(fn: () => void, ms: number): () => void;
}) {
  let state: TestRingState = { kind: 'idle' };
  let disposed = false;
  let clearHint: (() => void) | undefined;
  const controller = new AbortController();
  const listeners = new Set<() => void>();
  const set = (next: TestRingState) => {
    state = next;
    listeners.forEach((listener) => listener());
  };
  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    state: () => state,
    async start() {
      if (disposed || state.kind === 'sending') return;
      clearHint?.();
      clearHint = undefined;
      set({ kind: 'sending' });
      try {
        await deps.send(controller.signal);
        if (disposed) return;
        set({ kind: 'sent', hint: false });
        clearHint = deps.setTimer(() => {
          if (!disposed) set({ kind: 'sent', hint: true });
        }, TEST_RING_HINT_AFTER_MS);
      } catch (error) {
        if (!disposed) set({ kind: 'failed', copy: testRingErrorCopy(error) });
      }
    },
    dispose() {
      disposed = true;
      clearHint?.();
      controller.abort();
      listeners.clear();
    },
  };
}
