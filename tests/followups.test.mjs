import { test } from 'node:test';
import assert from 'node:assert/strict';
import { unsubSig, unsubUrl, emailFor, runFollowups, stopFollowups, stopPage } from '../netlify/lib/followups.mjs';

const secret = 'sb_secret_x', site = 'https://xms-creat.fr';
const row = { user_id: 'u1', email: 'lea@exemple.fr', first_name: 'Léa', items: [{ company: 'Boulangerie <b>', job_title: 'Vendeuse' }, { company: 'Hôtel du Parc', job_title: null }] };

test('signature de désinscription : stable, propre à chaque compte', () => {
  assert.equal(unsubSig(secret, 'u1'), unsubSig(secret, 'u1'));
  assert.notEqual(unsubSig(secret, 'u1'), unsubSig(secret, 'u2'));
  assert.notEqual(unsubSig(secret, 'u1'), unsubSig('autre', 'u1'));
  assert.match(unsubUrl(secret, 'u1'), /^https:\/\/xms-creat\.fr\/api\/rappels\/stop\?u=u1&s=[0-9a-f]{64}$/);
});

test('e-mail : liste échappée, liens, en-têtes de désinscription', () => {
  const m = emailFor(row, { site, secret });
  assert.equal(m.to, 'lea@exemple.fr');
  assert.match(m.subject, /2 candidatures à relancer/);
  assert.ok(m.html.includes('Boulangerie &lt;b&gt;') && !m.html.includes('<b>Boulangerie'));
  assert.match(m.text, /Boulangerie <b> — Vendeuse/); assert.match(m.text, /Hôtel du Parc/);
  for (const s of [m.text, m.html]) { assert.ok(s.includes(site + '/#candidatures')); assert.ok(s.includes(unsubUrl(secret, 'u1').replace(/&/g, s === m.html ? '&amp;' : '&'))); }
  assert.equal(m.headers['List-Unsubscribe'], `<${unsubUrl(secret, 'u1')}>`);
  assert.equal(m.headers['List-Unsubscribe-Post'], 'List-Unsubscribe=One-Click');
  assert.match(emailFor({ ...row, items: [row.items[1]] }, { site, secret }).subject, /1 candidature à relancer/);
  assert.match(emailFor({ ...row, first_name: null }, { site, secret }).text, /^Bonjour,/);
});

test('envoi du jour : date transmise, sans e-mail ignoré, échec isolé', async () => {
  const calls = [], sent = [];
  const db = async (path, opts) => { calls.push([path, opts]); return [row, { ...row, user_id: 'u2', email: '' }, { ...row, user_id: 'u3', email: 'x@y.fr' }, { ...row, user_id: 'u4', email: 'z@y.fr' }]; };
  const send = async m => { if (m.to === 'x@y.fr') throw new Error('smtp'); sent.push(m.to); };
  const r = await runFollowups({ db, send, secret, site, day: '2026-12-04', log: () => {} });
  assert.equal(calls[0][0], 'rpc/due_followups'); assert.deepEqual(calls[0][1], { method: 'POST', body: { day: '2026-12-04' } });
  assert.deepEqual(sent, ['lea@exemple.fr', 'z@y.fr']);
  assert.deepEqual(r, { sent: 2, failed: 1, skipped: 1 });
});

test('désinscription : signature vérifiée avant toute écriture', async () => {
  const calls = []; const db = async (p, o) => { calls.push([p, o]); return null; };
  assert.equal(await stopFollowups({ db, secret, uid: 'u1', sig: 'faux' }), false);
  assert.equal(await stopFollowups({ db, secret, uid: '', sig: unsubSig(secret, '') }), false);
  assert.equal(calls.length, 0);
  assert.equal(await stopFollowups({ db, secret, uid: 'u1', sig: unsubSig(secret, 'u1') }), true);
  assert.deepEqual(calls[0], ['profiles?id=eq.u1', { method: 'PATCH', body: { followup_emails: false } }]);
});

test('page de désinscription : bouton en POST, valeurs échappées', () => {
  const h = stopPage({ uid: 'u"1', sig: 'abc' });
  assert.match(h, /<form method="post"/); assert.ok(h.includes('u=u%221')); assert.ok(!h.includes('u"1'));
  assert.match(stopPage({ done: true }), /ne recevrez plus/);
  assert.match(stopPage({ error: true }), /lien n’est pas valide/);
});
