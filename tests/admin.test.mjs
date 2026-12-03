import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeServer } from '../netlify/lib/server.mjs';
import { adminGate } from '../netlify/lib/admin.mjs';

const env = { SUPABASE_SECRET_KEY: 'sb_secret_x' };
const res = (status, body) => ({ ok: status < 400, status, json: async () => body, text: async () => (body === undefined ? '' : JSON.stringify(body)) });
const ADMIN = { id: '11111111-1111-4111-8111-111111111111', email: 'admintech@xms-creat.fr', app_metadata: { role: 'admin' } };
const MEMBER = { id: '22222222-2222-4222-8222-222222222222', email: 'lea@x.fr', app_metadata: {} };
const req = (token, { method = 'GET', origin = 'https://xms-creat.fr', path = '/api/admin/membres', body } = {}) =>
  new Request('https://xms-creat.fr' + path, { method, headers: { ...(token ? { authorization: 'Bearer ' + token } : {}), ...(origin ? { origin } : {}), 'content-type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) });

/** Faux Supabase : sessions par jeton, plus un gestionnaire pour le reste. */
function fakeFetch(handler = () => { throw new Error('inattendu'); }) {
  const calls = [];
  const f = async (url, opts = {}) => {
    const m = opts.method || 'GET'; calls.push({ url, method: m, body: opts.body ? JSON.parse(opts.body) : undefined });
    if (url.endsWith('/auth/v1/user')) {
      const t = opts.headers.Authorization.slice(7);
      return t === 'admin' ? res(200, ADMIN) : t === 'member' ? res(200, MEMBER) : res(401, {});
    }
    return handler(url, m, opts.body ? JSON.parse(opts.body) : undefined);
  };
  return { f, calls };
}

test('getUser renvoie le rôle', async () => {
  const s = makeServer({ fetch: fakeFetch().f, env });
  assert.deepEqual(await s.getUser(req('admin')), { id: ADMIN.id, email: ADMIN.email, role: 'admin' });
  assert.equal((await s.getUser(req('member'))).role, null);
});

test('gate : sans session → 401', async () => {
  const g = await adminGate(makeServer({ fetch: fakeFetch().f, env }), req(null));
  assert.equal(g.ok, false); assert.equal(g.status, 401);
});

test('gate : session non admin → 403 sans données', async () => {
  const g = await adminGate(makeServer({ fetch: fakeFetch().f, env }), req('member'));
  assert.equal(g.status, 403); assert.deepEqual(g.body, { error: 'Accès réservé.' });
});

test('gate : admin → ok', async () => {
  const g = await adminGate(makeServer({ fetch: fakeFetch().f, env }), req('admin'));
  assert.equal(g.ok, true); assert.equal(g.admin.id, ADMIN.id);
});

export { env, res, ADMIN, MEMBER, req, fakeFetch };
