import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadScripts } from './helpers/load.mjs';

const w = loadScripts(['assets/js/content.js', 'assets/js/companies.js', 'assets/js/offers.js', 'assets/js/pro.js'], { URL, URLSearchParams });
const P = w.XMS_PRO, C = w.XMS_COMPANIES;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const card = { siret: '1', name: 'A', address: '69007 Lyon', activity: 'x', size: 'y' };

test('Entreprises : bouton « Ajouter au suivi » réservé aux Pro', () => {
  assert.match(C.cardHtml(card, esc), /data-track=/);
  assert.match(C.cardHtml(card, esc, { track: true }), /data-track=/);
  assert.doesNotMatch(C.cardHtml(card, esc, { track: false }), /data-track=/);
});

test('lien d’annonce : complété, refusé si invalide, vide = null', () => {
  assert.equal(P.normalizeUrl('www.indeed.fr/offre/1'), 'https://www.indeed.fr/offre/1');
  assert.equal(P.normalizeUrl('http://exemple.fr'), 'http://exemple.fr');
  assert.equal(P.normalizeUrl('  '), null);
  assert.equal(P.normalizeUrl('javascript:alert(1)'), undefined);
  assert.equal(P.normalizeUrl('pas un lien'), undefined);
});

test('ligne de candidature : relance due, détails, échappement', () => {
  const a = { id: 'x1', company: 'Boulangerie <b>', job_title: 'Vendeur', status: 'envoyee', applied_on: '2026-11-20', follow_up_on: '2026-12-01', job_url: 'https://exemple.fr/"x', contact: 'Mme Durand', notes: null };
  const h = P.rowHtml(a, '2026-12-03');
  assert.match(h, /class="ap-due"/); assert.match(h, /À relancer/);
  assert.match(h, /Détails \(2\)/); assert.match(h, /data-letter/);
  assert.ok(!h.includes('<b>')); assert.ok(h.includes('&quot;x'));
  const done = P.rowHtml({ ...a, status: 'refus' }, '2026-12-03');
  assert.doesNotMatch(done, /À relancer/);
  assert.equal(P.isDue({ ...a, follow_up_on: '2026-12-10' }, '2026-12-03'), false);
});
