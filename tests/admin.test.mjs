import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeServer } from '../netlify/lib/server.mjs';
import { adminGate, listMembers, getMember, givePass, refundOrder, setBlocked, deleteMember } from '../netlify/lib/admin.mjs';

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


/* ---------- Membres ---------- */
const UID = MEMBER.id;
const memberRow = { id: UID, email: 'lea@x.fr', first_name: 'Léa', created_at: '2026-12-01T10:00:00Z', last_sign_in_at: null, banned_until: null, offer: null, ends_at: null, resumes: 2, letters: 1, ai: 3 };

/** Faux Supabase pour les membres : base en mémoire + journal + appels Auth admin. */
function membersWorld({ member = memberRow, orders = [], passes = [] } = {}) {
  const st = { orders: orders.map(o => ({ ...o })), passes: passes.map(p => ({ ...p })), log: [], auth: [] };
  const { f, calls } = fakeFetch((url, m, body) => {
    const path = url.split('/rest/v1/')[1] || '';
    if (url.includes('/auth/v1/admin/users/')) { st.auth.push({ method: m, id: url.split('/users/')[1], body }); return res(200, {}); }
    if (path === 'rpc/admin_members') return res(200, [{ ...memberRow, total: 51 }]);
    if (path === 'rpc/admin_member') return res(200, member && body.uid === member.id ? [member] : []);
    if (path.startsWith('orders?select=')) return res(200, st.orders);
    if (path.startsWith('passes?select=')) return res(200, st.passes);
    if (path === 'passes' && m === 'POST') { st.passes.push(body); return res(201, [body]); }
    if (path.startsWith('passes?order_id=eq.') && m === 'DELETE') { const id = path.split('eq.')[1]; st.passes = st.passes.filter(p => p.order_id !== id); return res(204); }
    if (path.startsWith('orders?id=eq.') && m === 'PATCH') {
      const id = path.match(/id=eq\.([^&]+)/)[1]; const o = st.orders.find(x => x.id === id && x.status === 'PAID');
      if (!o) return res(200, []); Object.assign(o, body); return res(200, [o]);
    }
    if (path === 'admin_actions' && m === 'POST') { st.log.push(body); return res(201); }
    throw new Error('inattendu ' + m + ' ' + url);
  });
  return { st, calls, s: makeServer({ fetch: f, env }) };
}
const admin = { id: ADMIN.id, email: ADMIN.email, role: 'admin' };

test('liste : recherche passée au RPC, page 2 → off 50', async () => {
  const { s, calls } = membersWorld();
  const r = await listMembers(s, 'a%b,(c)', 2);
  assert.equal(r.status, 200); assert.equal(r.body.total, 51); assert.equal(r.body.pageSize, 50); assert.equal(r.body.members[0].email, 'lea@x.fr');
  const call = calls.find(c => c.url.endsWith('rpc/admin_members'));
  assert.deepEqual(call.body, { q: 'a%b,(c)', lim: 50, off: 50 });
  assert.ok(!call.url.includes('a%b'));
});

test('fiche : membre inconnu → 404', async () => {
  const { s } = membersWorld({ member: null });
  assert.equal((await getMember(s, UID)).status, 404);
});

test('fiche : id invalide → 400', async () => {
  const { s } = membersWorld();
  assert.equal((await getMember(s, 'pas-un-uuid')).status, 400);
});

test('pass offert : 30 jours par défaut, sans commande, journalisé', async () => {
  const { s, st } = membersWorld();
  const r = await givePass(s, admin, UID, 'pro');
  assert.equal(r.status, 201); assert.equal(st.passes.length, 1);
  const p = st.passes[0];
  assert.equal(p.offer, 'pro'); assert.equal(p.order_id, null); assert.equal(p.user_id, UID);
  assert.equal(Math.round((new Date(p.ends_at) - new Date(p.starts_at)) / 86_400_000), 30);
  assert.equal(st.log[0].action, 'pass_offert'); assert.equal(st.log[0].target_user_id, UID);
});

test('pass offert : offre ou durée invalide → 400', async () => {
  const { s, st } = membersWorld();
  assert.equal((await givePass(s, admin, UID, 'constructor')).status, 400);
  assert.equal((await givePass(s, admin, UID, 'plus', 0)).status, 400);
  assert.equal((await givePass(s, admin, UID, 'plus', 366)).status, 400);
  assert.equal(st.passes.length, 0);
});

test('remboursement : PAID → REFUNDED et pass supprimé', async () => {
  const { s, st } = membersWorld({ orders: [{ id: 'o1', user_id: UID, status: 'PAID' }], passes: [{ order_id: 'o1', offer: 'plus' }, { order_id: null, offer: 'pro' }] });
  const r = await refundOrder(s, admin, 'o1');
  assert.equal(r.status, 200); assert.equal(st.orders[0].status, 'REFUNDED');
  assert.deepEqual(st.passes.map(p => p.order_id), [null]);
  assert.equal(st.log[0].action, 'commande_remboursee');
});

test('remboursement deux fois → 409', async () => {
  const { s } = membersWorld({ orders: [{ id: 'o1', user_id: UID, status: 'PAID' }] });
  await refundOrder(s, admin, 'o1');
  assert.equal((await refundOrder(s, admin, 'o1')).status, 409);
});

test('blocage : ban_duration 876000h puis none ; journalisé', async () => {
  const { s, st } = membersWorld();
  assert.equal((await setBlocked(s, admin, UID, true)).status, 200);
  assert.equal((await setBlocked(s, admin, UID, false)).status, 200);
  assert.deepEqual(st.auth.map(a => [a.method, a.id, a.body.ban_duration]), [['PUT', UID, '876000h'], ['PUT', UID, 'none']]);
  assert.deepEqual(st.log.map(l => l.action), ['membre_bloque', 'membre_debloque']);
});

test('ni blocage ni suppression de soi-même → 400', async () => {
  const { s, st } = membersWorld();
  assert.equal((await setBlocked(s, admin, ADMIN.id, true)).status, 400);
  assert.equal((await deleteMember(s, admin, ADMIN.id)).status, 400);
  assert.equal(st.auth.length, 0);
});

test('suppression : appel Auth admin DELETE ; journalisé', async () => {
  const { s, st } = membersWorld();
  assert.equal((await deleteMember(s, admin, UID)).status, 200);
  assert.deepEqual(st.auth.map(a => [a.method, a.id]), [['DELETE', UID]]);
  assert.equal(st.log[0].action, 'membre_supprime'); assert.equal(st.log[0].details.email, 'lea@x.fr');
});
