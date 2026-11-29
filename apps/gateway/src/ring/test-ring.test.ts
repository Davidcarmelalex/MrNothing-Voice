import { DEMO_AGENT_ID, testRingResponseSchema } from '@twring/contracts';
import Fastify from 'fastify';
import { expect, it, vi } from 'vitest';

import { registerTestRingRoute } from './test-ring';

function setup(overrides: { admitted?: boolean; admitThrows?: boolean; refused?: string } = {}) {
  const app = Fastify();
  const scheduled: (() => void)[] = [];
  const cancelled: number[] = [];
  const ring = vi.fn(() =>
    Promise.resolve(
      overrides.refused === undefined
        ? { invite: { id: 'inv_1' } }
        : { refused: overrides.refused },
    ),
  );
  const admit = vi.fn(() =>
    overrides.admitThrows
      ? Promise.reject(new Error('disk'))
      : Promise.resolve(
          overrides.admitted === false
            ? { admitted: false as const, resetsAt: new Date('2026-11-30T00:00:00Z') }
            : { admitted: true as const, day: '2026-11-29' },
        ),
  );
  registerTestRingRoute(app, {
    ring: { ring } as never,
    limits: { admit },
    userFor: () => 'user_1',
    schedule: (run) => {
      scheduled.push(run);
      const index = scheduled.length - 1;
      return () => {
        cancelled.push(index);
      };
    },
    now: () => new Date('2026-11-29T10:00:00.000Z'),
  });
  return { app, ring, admit, scheduled, cancelled };
}

it('answers at once and rings 5 seconds later as Twring test', async () => {
  const { app, ring, scheduled } = setup();
  const response = await app.inject({ method: 'POST', url: '/v1/ring/test' });
  expect(response.statusCode).toBe(202);
  expect(testRingResponseSchema.parse(response.json())).toEqual({
    ring_at: '2026-11-29T10:00:05.000Z',
  });
  expect(ring).not.toHaveBeenCalled();
  scheduled[0]!();
  expect(ring).toHaveBeenCalledWith({
    userId: 'user_1',
    agentId: DEMO_AGENT_ID,
    agentName: 'Twring test',
    reason: 'Twring test ring',
    testRing: true,
  });
});

it('refuses the sixth test ring of the day', async () => {
  const { app, scheduled } = setup({ admitted: false });
  const response = await app.inject({ method: 'POST', url: '/v1/ring/test' });
  expect(response.statusCode).toBe(429);
  expect(response.json<{ error: unknown }>().error).toMatchObject({
    code: 'rate_limited',
    message: "You've sent 5 test rings today. Try again tomorrow.",
  });
  expect(scheduled).toHaveLength(0);
});

it('says so when the counter cannot be read', async () => {
  const { app } = setup({ admitThrows: true });
  expect((await app.inject({ method: 'POST', url: '/v1/ring/test' })).statusCode).toBe(503);
});

it('logs a refused ring without throwing', async () => {
  const { app, scheduled } = setup({ refused: 'no_ring_phone' });
  await app.inject({ method: 'POST', url: '/v1/ring/test' });
  expect(() => scheduled[0]!()).not.toThrow();
  await new Promise((resolve) => setImmediate(resolve));
});

it('cancels a ring that has not fired when the app closes', async () => {
  const { app, scheduled, cancelled } = setup();
  await app.inject({ method: 'POST', url: '/v1/ring/test' });
  await app.close();
  expect(cancelled).toEqual([0]);
  expect(scheduled).toHaveLength(1);
});

it('does not cancel a ring that already fired', async () => {
  const { app, scheduled, cancelled } = setup();
  await app.inject({ method: 'POST', url: '/v1/ring/test' });
  scheduled[0]!();
  await app.close();
  expect(cancelled).toEqual([]);
});
