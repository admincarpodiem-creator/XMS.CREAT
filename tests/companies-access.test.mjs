import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeServer } from '../netlify/lib/server.mjs';
import { companiesAccess } from '../netlify/lib/companies-access.mjs';

const res = (status, body) => ({ ok: status < 400, status, json: async () => body, text: async () => JSON.stringify(body) });
const world = (offer) => makeServer({ env: { SUPABASE_SECRET_KEY: 'k' }, fetch: async (url, opts = {}) => {
  if (url.endsWith('/auth/v1/user')) return opts.headers.Authorization === 'Bearer ok' ? res(200, { id: 'u1', email: 'a@b.c' }) : res(401, {});
  if (url.endsWith('/rest/v1/rpc/current_plan')) return res(200, offer ? [{ offer, starts_at: '2026-12-01T00:00:00Z', ends_at: '2027-01-01T00:00:00Z' }] : []);
  throw new Error('inattendu ' + url);
} });
const req = (token) => new Request('https://xms-creat.fr/api/entreprises?rome=D1214&citycode=69123', { headers: token ? { authorization: 'Bearer ' + token } : {} });

test('entreprises : sans session → 401', async () => {
  const r = await companiesAccess(world('plus'), req(null)); assert.equal(r.ok, false); assert.equal(r.status, 401);
});
test('entreprises : offre Essentiel → 402 « upgrade »', async () => {
  const r = await companiesAccess(world(null), req('ok'));
  assert.equal(r.status, 402); assert.deepEqual(r.body, { error: 'upgrade', feature: 'companies' });
});
test('entreprises : Plus et Pro → autorisé', async () => {
  for (const o of ['plus', 'pro']) { const r = await companiesAccess(world(o), req('ok')); assert.equal(r.ok, true, o); assert.equal(r.userId, 'u1'); }
});
