import type { AuthState } from '../auth';
import { secureStore } from '../platform/secure-store';

const SEEN_KEY = 'twring.onboarding_seen';

/** In this app process: first run was finished or left (old screens read this). */
let seen = false;
/** In this app process: Agents already sent the person to first run once. */
let shownThisRun = false;
/** The account whose first run is done on this phone, as last read or written. */
let seenFor: string | undefined;

export function onboardingSeen(): boolean {
  return seen;
}

export function markOnboardingSeen(): void {
  seen = true;
}

/** Old screens: onboarding shows while there is no agent and it hasn't been seen this session. */
export function shouldShowOnboarding(agentCount: number, alreadySeen: boolean): boolean {
  return agentCount === 0 && !alreadySeen;
}

/** Whose first run this is: the signed-in account, or one local id when sign-in is off. */
export function firstRunUser(auth: AuthState): string | undefined {
  if (auth.status === 'signed_in') return auth.userId;
  if (auth.status === 'disabled') return 'local';
  return undefined;
}

/** The loaded flag for this account, or undefined while another account's value (or none) is held. */
export function seenForUser(
  loaded: { userId: string; value: boolean } | undefined,
  userId: string | undefined,
): boolean | undefined {
  return loaded !== undefined && loaded.userId === userId ? loaded.value : undefined;
}

export async function loadOnboardingSeen(userId: string): Promise<boolean> {
  if (seenFor === userId) return true;
  const stored = await secureStore.getItemAsync(SEEN_KEY).catch(() => null);
  if (stored === userId) seenFor = userId;
  return stored === userId;
}

/** First run is done for this account: Ready reached, the demo finished, or left on purpose. */
export function rememberOnboardingSeen(userId: string): void {
  if (seenFor === userId) return;
  seen = true;
  seenFor = userId;
  void secureStore.setItemAsync(SEEN_KEY, userId).catch(() => undefined);
}

/** First run is already known done for this account in this app process. */
export function seenInProcess(userId: string): boolean {
  return seenFor === userId;
}

/** Test only: module state leaks between tests. */
export function resetOnboardingStateForTests(): void {
  seen = false;
  shownThisRun = false;
  seenFor = undefined;
}

export function noteFirstRunShown(): void {
  shownThisRun = true;
}

export function firstRunShownThisRun(): boolean {
  return shownThisRun;
}

export type FirstRunDecision = 'wait' | 'show' | 'skip' | 'skip-and-remember';

/**
 * Whether Agents opens first run (spec 5.3). Only a fresh list and a read flag decide; a person
 * with agents is marked seen silently; first run opens at most once per app run, so an empty
 * list never loops back into it.
 */
export function firstRunDecision(input: {
  agentCount: number | undefined;
  stale: boolean;
  seen: boolean | undefined;
  shownThisRun: boolean;
}): FirstRunDecision {
  if (input.seen === true) return 'skip';
  if (input.agentCount === undefined || input.stale || input.seen === undefined) return 'wait';
  if (input.agentCount > 0) return 'skip-and-remember';
  return input.shownThisRun ? 'skip' : 'show';
}
