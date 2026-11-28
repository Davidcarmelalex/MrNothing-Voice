import Fastify from 'fastify';
import { describe, expect, it } from 'vitest';

import { createRequestAuth, type ProfileResolver, type UserResolver } from '../auth';
import { FixedWindowLimiter } from '../rate-limit';
import { MemoryCollection } from '../store/collection';
import { createPlaceService, type PlaceRecord } from './places';
import { placesGate, registerPlaceRoutes } from './routes';

const userFor: UserResolver = (request) => String(request.headers['x-test-user'] ?? 'u0');
const profileFor: ProfileResolver = (request) => {
  const email = request.headers['x-test-email'];
  return typeof email === 'string' ? { email } : {};
};

function build(options: { limit: number | null }) {
  const places = new MemoryCollection<PlaceRecord>();
  const service = createPlaceService({
    places,
    limit: { read: () => Promise.resolve(options.limit) },
    now: () => new Date('2026-11-29T10:00:00.000Z'),
  });
  const app = Fastify();
  app.addHook('onRequest', placesGate({ service, profileFor, userFor }));
  registerPlaceRoutes(app, {
    service,
    profileFor,
    userFor,
    siteOrigins: ['https://twring.com'],
    userLimiter: new FixedWindowLimiter(30, 60 * 60_000),
  });
  app.get('/v1/agents', () => ({ ok: true }));
  app.delete('/v1/me/data', () => ({ ok: true }));
  return { app, places, service };
}

const as = (user: string, email = `${user}@x.co`) => ({
  'x-test-user': user,
  'x-test-email': email,
});

describe('place routes', () => {
  it('a new person gets a place and is a member; a second ask is the same', async () => {
    const { app, places } = build({ limit: 200 });
    const url = '/v1/me/access?via=site';
    const res = await app.inject({ method: 'GET', url, headers: as('u1', 'A@x.co') });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ member: true, email: 'a@x.co' });
    expect((await places.read())[0]).toMatchObject({ user_id: 'u1', via: 'site' });
    const again = await app.inject({ method: 'GET', url, headers: as('u1', 'A@x.co') });
    expect(again.json()).toEqual({ member: true, email: 'a@x.co' });
    expect(await places.read()).toHaveLength(1);
  });

  it('when full: member false, full true, opens_at next UTC midnight', async () => {
    const { app } = build({ limit: 0 });
    const res = await app.inject({ method: 'GET', url: '/v1/me/access', headers: as('u1') });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({
      member: false,
      email: 'u1@x.co',
      full: true,
      opens_at: '2026-11-30T00:00:00.000Z',
    });
  });

  it('records via=site and defaults to app when absent or unknown', async () => {
    const { app, places } = build({ limit: 200 });
    await app.inject({ method: 'GET', url: '/v1/me/access?via=site', headers: as('u1') });
    await app.inject({ method: 'GET', url: '/v1/me/access?via=mail', headers: as('u2') });
    await app.inject({ method: 'GET', url: '/v1/me/access', headers: as('u3') });
    expect((await places.read()).map((p) => p.via)).toEqual(['site', 'app', 'app']);
  });

  it('rate limits asks per user (31st in an hour is 429 rate_limited)', async () => {
    const { app } = build({ limit: 200 });
    for (let i = 0; i < 30; i += 1) {
      const ok = await app.inject({ method: 'GET', url: '/v1/me/access', headers: as('u1') });
      expect(ok.statusCode).toBe(200);
    }
    const res = await app.inject({ method: 'GET', url: '/v1/me/access', headers: as('u1') });
    expect(res.statusCode).toBe(429);
    expect(res.json<{ error: { code: string } }>().error.code).toBe('rate_limited');
  });

  it('OPTIONS from the site: 204 with allow-origin, methods GET, headers authorization', async () => {
    const { app } = build({ limit: 200 });
    const res = await app.inject({
      method: 'OPTIONS',
      url: '/v1/me/access',
      headers: { origin: 'https://twring.com' },
    });
    expect(res.statusCode).toBe(204);
    expect(res.headers['access-control-allow-origin']).toBe('https://twring.com');
    expect(res.headers['access-control-allow-methods']).toBe('GET');
    expect(res.headers['access-control-allow-headers']).toBe('authorization');
    expect(res.headers['access-control-max-age']).toBe('600');
  });

  it('OPTIONS from another origin: 204 without allow-origin', async () => {
    const { app } = build({ limit: 200 });
    const res = await app.inject({
      method: 'OPTIONS',
      url: '/v1/me/access',
      headers: { origin: 'https://evil.example' },
    });
    expect(res.statusCode).toBe(204);
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('GET with the site origin echoes allow-origin; vary Origin always', async () => {
    const { app } = build({ limit: 200 });
    const site = await app.inject({
      method: 'GET',
      url: '/v1/me/access',
      headers: { ...as('u1'), origin: 'https://twring.com' },
    });
    expect(site.headers['access-control-allow-origin']).toBe('https://twring.com');
    expect(site.headers.vary).toContain('Origin');
    const none = await app.inject({ method: 'GET', url: '/v1/me/access', headers: as('u2') });
    expect(none.headers['access-control-allow-origin']).toBeUndefined();
    expect(none.headers.vary).toContain('Origin');
  });

  it('GET /v1/signup/status: not full, then full with opens_at; never counts', async () => {
    const open = build({ limit: 5 });
    const res = await open.app.inject({ method: 'GET', url: '/v1/signup/status' });
    expect(res.json()).toEqual({ full: false });
    expect(await open.places.read()).toHaveLength(0);
    const full = build({ limit: 0 });
    const closed = await full.app.inject({ method: 'GET', url: '/v1/signup/status' });
    expect(closed.json()).toEqual({ full: true, opens_at: '2026-11-30T00:00:00.000Z' });
    expect(await full.places.read()).toHaveLength(0);
  });

  it('POST /v1/me/invite answers 410 invites_ended', async () => {
    const { app } = build({ limit: 200 });
    const res = await app.inject({ method: 'POST', url: '/v1/me/invite', headers: as('u1') });
    expect(res.statusCode).toBe(410);
    expect(res.json<{ error: { code: string } }>().error.code).toBe('invites_ended');
  });

  it('the gate: 403 not_invited without a place, passes with one, ignores OPTIONS and open routes', async () => {
    const { app } = build({ limit: 200 });
    const denied = await app.inject({ method: 'GET', url: '/v1/agents', headers: as('u1') });
    expect(denied.statusCode).toBe(403);
    expect(denied.json<{ error: { code: string } }>().error.code).toBe('not_invited');
    const del = await app.inject({ method: 'DELETE', url: '/v1/me/data', headers: as('u1') });
    expect(del.statusCode).toBe(200);
    await app.inject({ method: 'GET', url: '/v1/me/access', headers: as('u1') });
    const allowed = await app.inject({ method: 'GET', url: '/v1/agents', headers: as('u1') });
    expect(allowed.statusCode).toBe(200);
    const pre = await app.inject({ method: 'OPTIONS', url: '/v1/me/access' });
    expect(pre.statusCode).toBe(204);
  });

  it('the auth hook lets OPTIONS through without a token', async () => {
    const auth = createRequestAuth(() => Promise.reject(new Error('no token')));
    const app = Fastify();
    app.addHook('onRequest', (request, reply) => auth.hook(request, reply));
    app.options('/v1/anything', (_request, reply) => reply.code(204).send());
    app.get('/v1/anything', () => ({ ok: true }));
    expect((await app.inject({ method: 'OPTIONS', url: '/v1/anything' })).statusCode).toBe(204);
    expect((await app.inject({ method: 'GET', url: '/v1/anything' })).statusCode).not.toBe(200);
  });
});
