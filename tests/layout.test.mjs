import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadScripts } from './helpers/load.mjs';

const { XMS_LAYOUT } = loadScripts(['assets/js/layout.js']);
const hrefs = html => [...html.matchAll(/href="([^"]+)"/g)].map(m => m[1]);
const current = html => [...html.matchAll(/<a [^>]*href="([^"]+)"[^>]*aria-current="page"/g)].map(m => m[1]);

test('connecté : menu Espace de travail, Bilan, Entreprises et Mon compte', () => {
  const h = XMS_LAYOUT.header({ loggedIn: true, current: 'espace' });
  for (const x of ['#espace', '#bilan', '#entreprises', '#compte']) assert.ok(hrefs(h).includes(x), x);
  assert.ok(!hrefs(h).includes('#inscription'));
  assert.match(h, /Espace de travail/);
});
test('connecté dans l’onglet CV : Espace de travail est actif', () => {
  assert.deepEqual(current(XMS_LAYOUT.header({ loggedIn: true, current: 'espace-cv' })), ['#espace']);
});
test('visiteur : connexion et création de compte, pas de menu privé', () => {
  const h = XMS_LAYOUT.header({ loggedIn: false, current: 'accueil' });
  assert.ok(hrefs(h).includes('#connexion'));
  assert.ok(hrefs(h).includes('#inscription'));
});
test('visiteur : pas de lien Conseils, Entretien ni Bilan métier', () => {
  const h = hrefs(XMS_LAYOUT.header({ loggedIn: false, current: 'accueil' }));
  for (const x of ['/guides/', '#entretien', '#bilan']) assert.ok(!h.includes(x), x);
});
test('connecté : liens Conseils, Entretien et Bilan métier', () => {
  const h = hrefs(XMS_LAYOUT.header({ loggedIn: true, current: 'espace' }));
  for (const x of ['/guides/', '#entretien', '#bilan']) assert.ok(h.includes(x), x);
});
test('onglets de l’espace : seul l’onglet Lettres est actif', () => {
  const h = XMS_LAYOUT.subTabs('espace-lettres');
  assert.deepEqual(current(h), ['#espace-lettres']);
  assert.match(h, /Vue d’ensemble/); assert.match(h, />CV</); assert.match(h, />Lettres</);
});
test('menu : Candidatures et Offres ; onglet Analyse dans l’espace', () => {
  const h = XMS_LAYOUT.header({ loggedIn: true, current: 'candidatures' });
  assert.ok(hrefs(h).includes('#candidatures')); assert.ok(hrefs(h).includes('#offres'));
  assert.deepEqual(current(h), ['#candidatures']);
  assert.ok(hrefs(XMS_LAYOUT.header({ loggedIn: false, current: 'accueil' })).includes('#offres'));
  const t = XMS_LAYOUT.subTabs('espace-analyse');
  assert.deepEqual(current(t), ['#espace-analyse']);
});
test('menu : lien Admin seulement pour un admin', () => {
  assert.ok(hrefs(XMS_LAYOUT.header({ loggedIn: true, current: 'espace', isAdmin: true })).includes('#admin'));
  assert.ok(!hrefs(XMS_LAYOUT.header({ loggedIn: true, current: 'espace' })).includes('#admin'));
  assert.ok(!hrefs(XMS_LAYOUT.header({ loggedIn: false, current: 'accueil', isAdmin: true })).includes('#admin'));
});
