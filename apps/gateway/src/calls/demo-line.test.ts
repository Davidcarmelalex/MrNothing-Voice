import { DEMO_AGENT_ID, DEMO_CALL_MAX_S, TEST_RING_CALL_MAX_S } from '@twring/contracts';
import { FakeAgentAdapter, TEST_RING_TURN } from '@twring/agent-adapter';
import { expect, it } from 'vitest';

import { DEMO_AGENT_NAME, demoLineCall, isTestRingCall, TEST_RING_AGENT_NAME } from './demo-line';

it('is the scripted demo agent, capped at two minutes, speaking first', async () => {
  const call = demoLineCall('user_1');
  expect(call).toMatchObject({
    userId: 'user_1',
    agentId: DEMO_AGENT_ID,
    agentName: DEMO_AGENT_NAME,
    protocol: 'cord-rest',
    keyterms: [],
    maxDurationS: DEMO_CALL_MAX_S,
    openingTurn: 'hello',
  });
  expect(call.connector).toBeUndefined();
  const agent = await call.createAgent('call_1');
  expect(agent).toBeInstanceOf(FakeAgentAdapter);
});

it('is the short test line when answered from a test ring', () => {
  const extras = { openingTurn: TEST_RING_TURN };
  expect(isTestRingCall(extras)).toBe(true);
  expect(isTestRingCall({ openingTurn: 'hello' })).toBe(false);
  expect(isTestRingCall()).toBe(false);
  expect(demoLineCall('user_1', extras)).toMatchObject({
    agentName: TEST_RING_AGENT_NAME,
    maxDurationS: TEST_RING_CALL_MAX_S,
    openingTurn: TEST_RING_TURN,
  });
});
