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

import { passEmailFor, runPassReminders, parisDayIn, validSig } from '../netlify/lib/followups.mjs';

test('fin de pass : contenu selon l’offre, date à Paris, lien de désinscription propre', () => {
  const pro = passEmailFor({ user_id: 'u1', email: 'a@b.fr', first_name: 'Léa', offer: 'pro', ends_at: '2026-12-06T23:30:00Z' }, { site, secret });
  assert.equal(pro.subject, 'Votre pass Pro se termine lundi 7 décembre'); // 0 h 30 à Paris = le 7
  assert.match(pro.text, /suivi des candidatures/); assert.match(pro.text, /2,90 €/); assert.match(pro.text, /5,90 €/);
  assert.ok(pro.text.includes(site + '/#offres'));
  assert.ok(pro.text.includes(unsubUrl(secret, 'u1', site, 'pass'))); assert.match(unsubUrl(secret, 'u1', site, 'pass'), /&t=pass$/);
  const plus = passEmailFor({ user_id: 'u1', email: 'a@b.fr', first_name: null, offer: 'plus', ends_at: '2026-12-06T10:00:00Z' }, { site, secret });
  assert.match(plus.subject, /pass Plus se termine dimanche 6 décembre/);
  assert.doesNotMatch(plus.text, /suivi des candidatures/); assert.match(plus.text, /recherche d’entreprises/);
});

test('signatures : une désinscription « relance » ne vaut pas pour « fin de pass »', async () => {
  assert.equal(validSig(secret, 'u1', unsubSig(secret, 'u1'), 'pass'), false);
  assert.equal(validSig(secret, 'u1', unsubSig(secret, 'u1', 'pass'), 'pass'), true);
  assert.equal(validSig(secret, 'u1', unsubSig(secret, 'u1'), 'autre'), false);
  const calls = []; const db = async (p, o) => { calls.push([p, o]); return null; };
  assert.equal(await stopFollowups({ db, secret, uid: 'u1', sig: unsubSig(secret, 'u1', 'pass'), kind: 'pass' }), true);
  assert.deepEqual(calls[0], ['profiles?id=eq.u1', { method: 'PATCH', body: { pass_emails: false } }]);
  assert.match(stopPage({ uid: 'u1', sig: 'x', kind: 'pass' }), /t=pass/);
});

test('fins de pass du jour : J+3 à Paris, envois isolés', async () => {
  assert.equal(parisDayIn(3, new Date('2026-12-03T23:30:00Z')), '2026-12-07');
  const calls = [], sent = [];
  const db = async (p, o) => { calls.push([p, o]); return [{ user_id: 'u1', email: 'a@b.fr', offer: 'pro', ends_at: '2026-12-06T10:00:00Z' }, { user_id: 'u2', email: '', offer: 'plus', ends_at: '2026-12-06T10:00:00Z' }, { user_id: 'u3', email: 'x@y.fr', offer: 'plus', ends_at: '2026-12-06T10:00:00Z' }]; };
  const r = await runPassReminders({ db, secret, site, day: '2026-12-06', log: () => {}, send: async m => { if (m.to === 'x@y.fr') throw new Error('smtp'); sent.push(m.to); } });
  assert.deepEqual(calls[0], ['rpc/ending_passes', { method: 'POST', body: { day: '2026-12-06' } }]);
  assert.deepEqual(sent, ['a@b.fr']); assert.deepEqual(r, { sent: 1, failed: 1, skipped: 1 });
});
