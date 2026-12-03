import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeServer } from '../netlify/lib/server.mjs';
import { adminGate, setTestPlan, listMembers, getMember, givePass, refundOrder, setBlocked, deleteMember, seoState, publishSeo, restoreSeo, previewPage } from '../netlify/lib/admin.mjs';
import { makeGitHub } from '../netlify/lib/github.mjs';
import { readFileSync } from 'node:fs';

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
    if (path === 'rpc/admin_traffic') { st.trafficDays = body.days; return res(200, { total: 10, previous: 0, daily: [], pages: [], sources: [] }); }
    if (path === 'rpc/admin_member') return res(200, member && body.uid === member.id ? [member] : []);
    if (path.startsWith('orders?select=')) return res(200, st.orders);
    if (path.startsWith('passes?select=')) return res(200, st.passes);
    if (path === 'passes' && m === 'POST') { st.passes.push(body); return res(201, [body]); }
    if (path.startsWith('passes?user_id=eq.') && path.includes('order_id=is.null') && m === 'DELETE') { const uid = path.match(/user_id=eq\.([^&]+)/)[1]; st.passes = st.passes.filter(p => !(p.user_id === uid && p.order_id == null)); return res(204); }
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

/* ---------- Pages SEO ---------- */
const REPO_FILES = ['seo/metiers.json', 'seo/familles.json', 'seo/guides.json', 'seo/bilan.json', 'assets/js/content.js'];
const API = 'https://api.github.com/repos/admincarpodiem-creator/XMS.CREAT';
const b64 = (t) => Buffer.from(t, 'utf8').toString('base64');

/** Faux GitHub : un sha par fichier, des anciennes versions par commit. */
function githubWorld() {
  const files = Object.fromEntries(REPO_FILES.map((p, i) => [p, { content: readFileSync(new URL('../' + p, import.meta.url), 'utf8'), sha: 'sha' + i }]));
  const old = { c0ffee: { 'seo/bilan.json': JSON.stringify({ intro: 'Ancienne intro du bilan métier.', pourQui: 'Pour tout le monde.', limites: 'Un outil d’exploration.' }) } };
  const writes = [];
  const f = async (url, opts = {}) => {
    const m = opts.method || 'GET';
    assert.equal(opts.headers.Authorization, 'Bearer ghp_test');
    const u = new URL(url);
    if (u.pathname.startsWith('/repos/admincarpodiem-creator/XMS.CREAT/contents/')) {
      const path = decodeURIComponent(u.pathname.split('/contents/')[1]);
      if (m === 'GET') {
        const ref = u.searchParams.get('ref');
        if (ref !== 'main') return res(200, { content: b64(old[ref][path]), sha: 'old' });
        return files[path] ? res(200, { content: b64(files[path].content), sha: files[path].sha }) : res(404, {});
      }
      if (m === 'PUT') {
        const body = JSON.parse(opts.body);
        if (body.sha !== files[path].sha) return res(409, { message: 'sha mismatch' });
        files[path] = { content: Buffer.from(body.content, 'base64').toString('utf8'), sha: 'new' + writes.length };
        writes.push({ path, message: body.message, branch: body.branch });
        return res(200, { content: { sha: files[path].sha } });
      }
    }
    if (u.pathname === '/repos/admincarpodiem-creator/XMS.CREAT/commits') return res(200, [{ sha: 'c0ffee1234', commit: { message: 'SEO', committer: { date: '2026-12-03T10:00:00Z' } } }]);
    throw new Error('inattendu ' + m + ' ' + url);
  };
  return { files, writes, gh: makeGitHub({ fetch: f, token: 'ghp_test' }) };
}
const draft = (files, path, change) => { const d = JSON.parse(files[path].content); change(d); return JSON.stringify(d, null, 1); };

test('état SEO : 4 fichiers lus avec leur sha', async () => {
  const { gh } = githubWorld();
  const r = await seoState(gh);
  assert.deepEqual(Object.keys(r.body.files).sort(), ['seo/bilan.json', 'seo/familles.json', 'seo/guides.json', 'seo/metiers.json']);
  assert.equal(r.body.files['seo/bilan.json'].sha, 'sha3');
  assert.ok(r.body.files['seo/metiers.json'].data.vendeur.cvIntro);
});

test('publication valide : écrite avec le sha connu et le bon message', async () => {
  const { gh, files, writes } = githubWorld();
  const s = membersWorld().s;
  const content = draft(files, 'seo/bilan.json', d => { d.intro = 'Nouvelle intro du bilan métier, plus claire.'; });
  const r = await publishSeo(s, gh, admin, 'seo/bilan.json', content, 'sha3');
  assert.equal(r.status, 200);
  assert.deepEqual(writes, [{ path: 'seo/bilan.json', message: 'SEO : seo/bilan.json modifié depuis l’admin', branch: 'main' }]);
  assert.ok(files['seo/bilan.json'].content.includes('Nouvelle intro'));
});

test('JSON mal formé → 400 sans écriture', async () => {
  const { gh, writes } = githubWorld();
  const r = await publishSeo(membersWorld().s, gh, admin, 'seo/bilan.json', '{ pas du json', 'sha3');
  assert.equal(r.status, 400); assert.equal(writes.length, 0);
});

test('champ manquant (cvIntro de vendeur vide) → 400 avec le nom du métier, sans écriture', async () => {
  const { gh, files, writes } = githubWorld();
  const content = draft(files, 'seo/metiers.json', d => { d.vendeur.cvIntro = ''; });
  const r = await publishSeo(membersWorld().s, gh, admin, 'seo/metiers.json', content, 'sha0');
  assert.equal(r.status, 400); assert.match(r.body.error, /vendeur/); assert.equal(writes.length, 0);
});

test('fichier non autorisé (assets/js/app.js) → 400', async () => {
  const { gh, writes } = githubWorld();
  assert.equal((await publishSeo(membersWorld().s, gh, admin, 'assets/js/app.js', '{}', 'x')).status, 400);
  assert.equal(writes.length, 0);
});

test('sha périmé → 409', async () => {
  const { gh, files } = githubWorld();
  const content = draft(files, 'seo/bilan.json', d => { d.intro = 'Autre intro du bilan, assez longue.'; });
  assert.equal((await publishSeo(membersWorld().s, gh, admin, 'seo/bilan.json', content, 'perime')).status, 409);
});

test('restauration : contenu de la version choisie, vérifié puis écrit', async () => {
  const { gh, files, writes } = githubWorld();
  const r = await restoreSeo(membersWorld().s, gh, admin, 'seo/bilan.json', 'c0ffee', 'sha3');
  assert.equal(r.status, 200);
  assert.ok(files['seo/bilan.json'].content.includes('Ancienne intro'));
  assert.equal(writes[0].message, 'SEO : seo/bilan.json restauré (c0ffee)');
});

test('aperçu : HTML de /cv/vendeur/ avec le texte du brouillon', async () => {
  const { gh, files } = githubWorld();
  const content = draft(files, 'seo/metiers.json', d => { d.vendeur.cvIntro = 'Texte d’aperçu tout neuf pour la page vendeur.'; });
  const r = await previewPage(gh, 'seo/metiers.json', content, '/cv/vendeur/');
  assert.equal(r.status, 200); assert.ok(r.body.html.includes('Texte d’aperçu tout neuf'));
});

/* ---------- Routage ---------- */
import { route } from '../netlify/lib/admin-routes.mjs';

test('route : non admin → 403 sur /api/admin/membres', async () => {
  const r = await route(req('member'), { server: membersWorld().s, gh: null });
  assert.equal(r.status, 403); assert.deepEqual(await r.json(), { error: 'Accès réservé.' });
});

test('route : POST sans bonne origine → 403', async () => {
  const r = await route(req('admin', { method: 'POST', origin: 'https://evil.example', path: `/api/admin/membres/${UID}/bloquer`, body: { blocked: true } }), { server: membersWorld().s, gh: null });
  assert.equal(r.status, 403);
});

test('route : chemin inconnu → 404', async () => {
  const r = await route(req('admin', { path: '/api/admin/nimporte' }), { server: membersWorld().s, gh: null });
  assert.equal(r.status, 404);
});

test('sans jeton GitHub : SEO 503, membres toujours disponibles', async () => {
  const { s } = membersWorld();
  const seo = await route(req('admin', { path: '/api/admin/seo' }), { server: s, gh: null });
  assert.equal(seo.status, 503); assert.deepEqual(await seo.json(), { error: 'Publication non configurée.' });
  const m = await route(req('admin', { path: '/api/admin/membres?q=lea&page=1' }), { server: s, gh: null });
  assert.equal(m.status, 200); assert.equal((await m.json()).total, 51);
});

test('route : actions membres reliées', async () => {
  const { s, st } = membersWorld({ orders: [{ id: 'o1', user_id: UID, status: 'PAID' }] });
  const post = (path, body) => route(req('admin', { method: 'POST', path, body }), { server: s, gh: null });
  assert.equal((await post(`/api/admin/membres/${UID}/pass`, { offer: 'plus', days: 10 })).status, 201);
  assert.equal((await post('/api/admin/commandes/o1/rembourser', {})).status, 200);
  assert.equal((await post(`/api/admin/membres/${UID}/bloquer`, { blocked: true })).status, 200);
  const del = await route(req('admin', { method: 'DELETE', path: `/api/admin/membres/${UID}` }), { server: s, gh: null });
  assert.equal(del.status, 200);
  assert.deepEqual(st.log.map(l => l.action), ['pass_offert', 'commande_remboursee', 'membre_bloque', 'membre_supprime']);
});

/* ---------- Accès de test de l'administrateur ---------- */
test('accès de test Pro : un pass offert à l’admin, d’un an, qui remplace l’ancien accès de test', async () => {
  const { s, st } = membersWorld({ passes: [{ user_id: ADMIN.id, offer: 'plus', order_id: null }, { user_id: ADMIN.id, offer: 'plus', order_id: 'o9' }] });
  const r = await setTestPlan(s, admin, 'pro');
  assert.equal(r.status, 200);
  const mine = st.passes.filter(p => p.user_id === ADMIN.id);
  assert.deepEqual(mine.map(p => [p.offer, p.order_id]), [['plus', 'o9'], ['pro', null]]);
  const p = mine[1];
  assert.ok(Math.abs(new Date(p.starts_at) - Date.now()) < 60_000);
  assert.equal(Math.round((new Date(p.ends_at) - new Date(p.starts_at)) / 86_400_000), 365);
  assert.equal(st.log[0].action, 'acces_test'); assert.deepEqual(st.log[0].details, { offer: 'pro' });
});

test('accès de test Essentiel : retire seulement les pass offerts de l’admin', async () => {
  const { s, st } = membersWorld({ passes: [{ user_id: ADMIN.id, offer: 'pro', order_id: null }, { user_id: UID, offer: 'pro', order_id: null }] });
  assert.equal((await setTestPlan(s, admin, 'essentiel')).status, 200);
  assert.deepEqual(st.passes.map(p => p.user_id), [UID]);
});

test('accès de test : offre inconnue → 400', async () => {
  const { s, st } = membersWorld();
  assert.equal((await setTestPlan(s, admin, 'constructor')).status, 400);
  assert.equal(st.passes.length, 0);
});

test('route : POST /api/admin/mon-acces', async () => {
  const { s, st } = membersWorld();
  const r = await route(req('admin', { method: 'POST', path: '/api/admin/mon-acces', body: { offer: 'plus' } }), { server: s, gh: null });
  assert.equal(r.status, 200); assert.equal(st.passes[0].offer, 'plus');
  const no = await route(req('member', { method: 'POST', path: '/api/admin/mon-acces', body: { offer: 'pro' } }), { server: s, gh: null });
  assert.equal(no.status, 403);
});

test('trafic : 7 jours par défaut, 30 accepté, autre valeur → 7', async () => {
  const { s, st } = membersWorld();
  const get = (q) => route(req('admin', { path: '/api/admin/trafic' + q }), { server: s, gh: null });
  let r = await get(''); assert.equal(r.status, 200); assert.equal(st.trafficDays, 7); assert.equal((await r.json()).total, 10);
  await get('?jours=30'); assert.equal(st.trafficDays, 30);
  await get('?jours=999'); assert.equal(st.trafficDays, 7);
  assert.equal((await route(req('member', { path: '/api/admin/trafic' }), { server: s, gh: null })).status, 403);
});
