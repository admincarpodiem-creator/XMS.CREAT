import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeServer } from '../netlify/lib/server.mjs';

const env = { SUPABASE_SECRET_KEY: 'sb_secret_x', SUMUP_API_KEY: 'sk_live_x', SUMUP_MERCHANT_CODE: 'MTEST' };
const res = (status, body) => ({ ok: status < 400, status, json: async () => body, text: async () => (body === undefined ? '' : JSON.stringify(body)) });

// Faux Supabase + SumUp en mémoire.
function world({ order, checkout, passes = [], failPassOnce = false }) {
  const state = { order: { ...order }, passes: [...passes], calls: [], failPass: failPassOnce };
  const f = async (url, opts = {}) => {
    const m = opts.method || 'GET'; state.calls.push(m + ' ' + url);
    if (url.startsWith('https://api.sumup.com/v0.1/checkouts/')) return res(200, checkout);
    if (url.includes('/rest/v1/orders?select=*&checkout_id=')) return res(200, state.order.checkout_id && url.endsWith(state.order.checkout_id) ? [state.order] : []);
    if (url.includes('/rest/v1/orders?id=') && m === 'PATCH') {
      const body = JSON.parse(opts.body);
      if (url.includes('status=eq.PENDING') && state.order.status !== 'PENDING') return res(200, []);
      Object.assign(state.order, body); return res(200, [state.order]);
    }
    if (url.includes('/rest/v1/passes?select=')) {
      const oid = url.match(/order_id=eq\.([^&]+)/)?.[1];
      return res(200, oid ? state.passes.filter(p => p.order_id === oid) : state.passes);
    }
    if (url.endsWith('/rest/v1/passes') && m === 'POST') {
      if (state.failPass) { state.failPass = false; return res(500, {}); }
      state.passes.push(JSON.parse(opts.body)); return res(201);
    }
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

test('pass non créé après paiement (panne) : créé à la confirmation suivante', async () => {
  const { state, s } = world({ order, checkout: paid, failPassOnce: true });
  await assert.rejects(() => s.confirmOrder('c1', { userId: 'u1' }));
  assert.equal(state.order.status, 'PAID'); assert.equal(state.passes.length, 0);
  const r = await s.confirmOrder('c1', { userId: 'u1' });
  assert.equal(r.status, 'PAID'); assert.equal(state.passes.length, 1); assert.equal(state.passes[0].order_id, 'o1');
  await s.confirmOrder('c1', { userId: 'u1' });
  assert.equal(state.passes.length, 1);
});

// Réservation du quota d'IA : la ligne est écrite avant l'appel, puis comptée.
function aiWorld(existing) {
  const rows = Array.from({ length: existing }, (_, i) => ({ id: i + 1, user_id: 'u1' }));
  let next = existing + 1;
  const f = async (url, opts = {}) => {
    const m = opts.method || 'GET';
    if (url.endsWith('/rest/v1/ai_usage') && m === 'POST') { const row = { id: next++, ...JSON.parse(opts.body) }; rows.push(row); return res(201, [row]); }
    if (url.includes('/rest/v1/ai_usage?select=id') && m === 'GET') { const lte = Number(url.match(/id=lte\.(\d+)/)?.[1] || Infinity); return res(200, rows.filter(r => r.id <= lte).map(r => ({ id: r.id }))); }
    if (url.includes('/rest/v1/ai_usage?id=eq.') && m === 'DELETE') { const id = Number(url.match(/id=eq\.(\d+)/)[1]); rows.splice(rows.findIndex(r => r.id === id), 1); return res(204); }
    throw new Error('inattendu ' + m + ' ' + url);
  };
  return { rows, s: makeServer({ fetch: f, env }) };
}
const free = { offer: null, starts_at: null, ends_at: null };

test('IA : réservation acceptée sous la limite', async () => {
  const { rows, s } = aiWorld(1);
  const r = await s.reserveAi('u1', free, 'reformulate');
  assert.equal(r.ok, true); assert.equal(r.used, 2); assert.equal(r.limit, 3); assert.equal(rows.length, 2);
});
test('IA : réservation refusée et annulée au-delà de la limite', async () => {
  const { rows, s } = aiWorld(3);
  const r = await s.reserveAi('u1', free, 'reformulate');
  assert.equal(r.ok, false); assert.equal(r.used, 3); assert.equal(rows.length, 3);
});
test('IA : deux demandes simultanées pour la dernière place, une seule passe', async () => {
  const { rows, s } = aiWorld(2);
  const [a, b] = await Promise.all([s.reserveAi('u1', free, 'reformulate'), s.reserveAi('u1', free, 'reformulate')]);
  assert.equal([a, b].filter(x => x.ok).length, 1); assert.equal(rows.length, 3);
});
test('IA : réservation rendue si la réponse échoue', async () => {
  const { rows, s } = aiWorld(0);
  const r = await s.reserveAi('u1', free, 'reformulate');
  await s.releaseAi(r.id);
  assert.equal(rows.length, 0);
});
