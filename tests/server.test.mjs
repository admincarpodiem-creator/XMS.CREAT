import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeServer } from '../netlify/lib/server.mjs';

const env = { SUPABASE_SECRET_KEY: 'sb_secret_x', SUMUP_API_KEY: 'sk_live_x', SUMUP_MERCHANT_CODE: 'MTEST' };
const res = (status, body) => ({ ok: status < 400, status, json: async () => body, text: async () => (body === undefined ? '' : JSON.stringify(body)) });

// Faux Supabase + SumUp en mémoire.
function world({ order, checkout, passes = [] }) {
  const state = { order: { ...order }, passes: [...passes], calls: [] };
  const f = async (url, opts = {}) => {
    const m = opts.method || 'GET'; state.calls.push(m + ' ' + url);
    if (url.startsWith('https://api.sumup.com/v0.1/checkouts/')) return res(200, checkout);
    if (url.includes('/rest/v1/orders?select=*&checkout_id=')) return res(200, state.order.checkout_id && url.endsWith(state.order.checkout_id) ? [state.order] : []);
    if (url.includes('/rest/v1/orders?id=') && m === 'PATCH') {
      const body = JSON.parse(opts.body);
      if (url.includes('status=eq.PENDING') && state.order.status !== 'PENDING') return res(200, []);
      Object.assign(state.order, body); return res(200, [state.order]);
    }
    if (url.includes('/rest/v1/passes?select=')) return res(200, state.passes);
    if (url.endsWith('/rest/v1/passes') && m === 'POST') { state.passes.push(JSON.parse(opts.body)); return res(201); }
    throw new Error('inattendu ' + m + ' ' + url);
  };
  return { state, s: makeServer({ fetch: f, env }) };
}
const order = { id: 'o1', user_id: 'u1', offer: 'plus', amount_cents: 290, checkout_id: 'c1', status: 'PENDING' };
const paid = { id: 'c1', status: 'PAID', amount: 2.9, currency: 'EUR', checkout_reference: 'o1', merchant_code: 'MTEST' };

test('paiement confirmé : commande payée et un seul pass, même si on confirme deux fois', async () => {
  const { state, s } = world({ order, checkout: paid });
  const r1 = await s.confirmOrder('c1', { userId: 'u1' });
  assert.equal(r1.status, 'PAID'); assert.equal(state.order.status, 'PAID'); assert.equal(state.passes.length, 1);
  assert.equal(state.passes[0].offer, 'plus'); assert.equal(state.passes[0].order_id, 'o1');
  const r2 = await s.confirmOrder('c1', { userId: 'u1' });
  assert.equal(r2.alreadyActive, true); assert.equal(state.passes.length, 1);
});
test('montant différent : aucun pass', async () => {
  const { state, s } = world({ order, checkout: { ...paid, amount: 0.5 } });
  assert.equal((await s.confirmOrder('c1')).status, 'mismatch'); assert.equal(state.passes.length, 0); assert.equal(state.order.status, 'PENDING');
});
test('commande d’une autre personne : ignorée', async () => {
  const { state, s } = world({ order, checkout: paid });
  assert.equal((await s.confirmOrder('c1', { userId: 'u2' })).status, 'unknown'); assert.equal(state.passes.length, 0);
});
test('paiement échoué ou en attente : pas de pass', async () => {
  const a = world({ order, checkout: { ...paid, status: 'FAILED' } });
  assert.equal((await a.s.confirmOrder('c1')).status, 'FAILED'); assert.equal(a.state.order.status, 'FAILED'); assert.equal(a.state.passes.length, 0);
  const b = world({ order, checkout: { ...paid, status: 'PENDING' } });
  assert.equal((await b.s.confirmOrder('c1')).status, 'PENDING'); assert.equal(b.state.passes.length, 0);
});
test('paiement inconnu', async () => {
  const { s } = world({ order, checkout: paid });
  assert.equal((await s.confirmOrder('zzz')).status, 'unknown');
});
test('pass à la suite d’un pass Plus actif', async () => {
  const future = new Date(Date.now() + 10 * 86400000).toISOString();
  const { state, s } = world({ order, checkout: paid, passes: [{ offer: 'plus', starts_at: new Date().toISOString(), ends_at: future }] });
  await s.confirmOrder('c1');
  assert.equal(state.passes[1].starts_at, new Date(future).toISOString());
});
