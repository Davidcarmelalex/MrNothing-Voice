import { FakeAgentAdapter } from '@twring/agent-adapter';
import { DEMO_AGENT_ID, DEMO_CALLS_PER_DAY } from '@twring/contracts';

import { DEEPGRAM_DEFAULT_VOICE_ID } from '../agents/voices';

import { utcDay, nextUtcMidnight } from './daily-limits';
import type { SavedAgentCall } from './registry';

/** The built-in demo line (redesign spec 5.4): a scripted agent anyone can call without setup. */
export function isDemoAgent(agentId: string | undefined): boolean {
  return agentId === DEMO_AGENT_ID;
}

export function demoLineAgent(userId: string): SavedAgentCall {
  return {
    userId,
    agentId: DEMO_AGENT_ID,
    agentName: 'Twring demo',
    protocol: 'cord-rest',
    voiceId: DEEPGRAM_DEFAULT_VOICE_ID,
    keyterms: [],
    createAgent: () => Promise.resolve(new FakeAgentAdapter({ publicDemo: true })),
  };
}

export type DemoAdmission = { admitted: true; day: string } | { admitted: false; resetsAt: Date };

/**
 * Demo calls per person per UTC day. Kept in memory: a restart gives people their calls back,
 * which costs little because each demo call is short and still counts against the daily allowance.
 */
export class DemoLimits {
  private readonly counts = new Map<string, number>();

  constructor(
    private readonly perDay: number = DEMO_CALLS_PER_DAY,
    private readonly now: () => Date = () => new Date(),
  ) {}

  admit(userId: string): DemoAdmission {
    const now = this.now();
    const day = utcDay(now);
    for (const key of this.counts.keys()) if (!key.startsWith(`${day}|`)) this.counts.delete(key);
    const key = `${day}|${userId}`;
    const used = this.counts.get(key) ?? 0;
    if (used >= this.perDay) return { admitted: false, resetsAt: nextUtcMidnight(now) };
    this.counts.set(key, used + 1);
    return { admitted: true, day };
  }

  refund(userId: string, day: string): void {
    const key = `${day}|${userId}`;
    const used = this.counts.get(key);
    if (used !== undefined && used > 0) this.counts.set(key, used - 1);
  }
}
