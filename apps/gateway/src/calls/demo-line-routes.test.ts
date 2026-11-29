import { loadGatewayEnv } from '@twring/config/gateway';
import {
  createCallResponseSchema,
  DEMO_AGENT_ID,
  DEMO_CALL_MAX_S,
  errorResponseSchema,
} from '@twring/contracts';
import { gatewayEnvFixture } from '@twring/test-fixtures';
import { afterEach, describe, expect, it } from 'vitest';

import { buildApp } from '../app';
import type { RoomService } from '../livekit/rooms';
import { FakeSttProvider, FakeTtsProvider } from '../voice/testing';

import { DemoLimits } from './demo-line';
import { CallRegistry } from './registry';
import { FakeTransport, ManualScheduler, flushMicrotasks, recordingLogger } from './testing';

const rooms: RoomService = {
  deleteRoom: () => Promise.resolve(),
  removeParticipant: () => Promise.resolve(),
  ping: () => Promise.resolve(),
};

const apps: ReturnType<typeof buildApp>[] = [];
afterEach(async () => {
  await Promise.all(apps.splice(0).map((app) => app.close()));
});

function setup(overrides: Record<string, string> = {}) {
  const env = loadGatewayEnv(gatewayEnvFixture({ CALL_MAX_DURATION_S: '1800', ...overrides }));
  const scheduler = new ManualScheduler();
  const transports: FakeTransport[] = [];
  const registry = new CallRegistry({
    env,
    liveKitUrl: 'wss://cord-test.livekit.invalid',
    rooms,
    tokens: {
      caller: () => Promise.resolve('caller-token'),
      gateway: () => Promise.resolve('gateway-token'),
    },
    transports: () => {
      const transport = new FakeTransport();
      queueMicrotask(() => transport.emit({ type: 'caller_joined' }));
      transports.push(transport);
      return transport;
    },
    voice: { stt: new FakeSttProvider(), tts: new FakeTtsProvider() },
    sttForKeyterms: () => new FakeSttProvider(),
    ttsForVoice: () => new FakeTtsProvider(),
    scheduler,
    logger: recordingLogger(),
    now: () => new Date('2026-12-01T12:00:00Z'),
  });
  const app = buildApp({
    env,
    onError: () => undefined,
    userFor: () => 'user-1',
    calls: {
      registry,
      createRatePerMinute: 100,
      allowTestLine: false,
      demoLimits: new DemoLimits(2, () => new Date('2026-12-01T12:00:00Z')),
    },
  });
  apps.push(app);
  const call = () =>
    app.inject({ method: 'POST', url: '/v1/calls', payload: { agent_id: DEMO_AGENT_ID } });
  return { app, registry, scheduler, transports, call };
}

describe('the demo line over the API', () => {
  it('starts without a saved agent and ends at the demo cap', async () => {
    const { call, scheduler, transports } = setup();
    const created = await call();
    expect(created.statusCode).toBe(201);
    createCallResponseSchema.parse(created.json());
    await flushMicrotasks();
    scheduler.advance((DEMO_CALL_MAX_S - 1) * 1000);
    await flushMicrotasks();
    expect(transports[0]?.endReasons).toEqual([]);
    scheduler.advance(1_000);
    await flushMicrotasks();
    expect(transports[0]?.endReasons).toEqual(['max_duration']);
  });

  it('refuses the third call of the day with demo_limit_reached and the reset time', async () => {
    const { call, app } = setup();
    for (let i = 0; i < 2; i += 1) {
      const created = await call();
      expect(created.statusCode).toBe(201);
      const callId = createCallResponseSchema.parse(created.json()).call_id;
      await app.inject({ method: 'POST', url: `/v1/calls/${callId}/end` });
    }
    const refused = await call();
    expect(refused.statusCode).toBe(429);
    expect(errorResponseSchema.parse(refused.json()).error).toMatchObject({
      code: 'demo_limit_reached',
      resets_at: '2026-12-02T00:00:00.000Z',
    });
  });

  it('gives the count back when the start is refused after it was counted', async () => {
    const { call, registry } = setup();
    // Capacity is full, so create refuses after the demo count: refused starts must not keep it.
    Object.defineProperty(registry, 'activeCount', { get: () => 999 });
    for (let i = 0; i < 3; i += 1) expect((await call()).statusCode).toBe(503);
  });
});
