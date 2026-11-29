import { DEMO_AGENT_ID } from '@twring/contracts';
import { describe, expect, it } from 'vitest';

import { demoLineAgent, DemoLimits, isDemoAgent } from './demo-line';

describe('demo line', () => {
  it('recognises only its own agent id', () => {
    expect(isDemoAgent(DEMO_AGENT_ID)).toBe(true);
    expect(isDemoAgent('agt_abcdefghij0123456789')).toBe(false);
    expect(isDemoAgent(undefined)).toBe(false);
  });

  it('builds a scripted agent for the caller', async () => {
    const agent = demoLineAgent('u1');
    expect(agent.userId).toBe('u1');
    expect(agent.connector).toBeUndefined();
    expect(await agent.createAgent('call_x')).toBeDefined();
  });

  it('allows three calls a UTC day, refunds, and resets at midnight', () => {
    let now = new Date('2026-12-01T10:00:00Z');
    const limits = new DemoLimits(3, () => now);
    const first = limits.admit('u1');
    expect(first.admitted).toBe(true);
    limits.admit('u1');
    limits.admit('u1');
    const refused = limits.admit('u1');
    expect(refused).toEqual({ admitted: false, resetsAt: new Date('2026-12-02T00:00:00Z') });
    expect(limits.admit('u2').admitted).toBe(true);
    if (first.admitted) limits.refund('u1', first.day);
    expect(limits.admit('u1').admitted).toBe(true);
    now = new Date('2026-12-02T00:00:01Z');
    expect(limits.admit('u1').admitted).toBe(true);
  });
});
