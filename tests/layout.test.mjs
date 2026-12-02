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
  assert.ok(!hrefs(h).includes('#bilan'));
});
test('onglets de l’espace : seul l’onglet Lettres est actif', () => {
  const h = XMS_LAYOUT.subTabs('espace-lettres');
  assert.deepEqual(current(h), ['#espace-lettres']);
  assert.match(h, /Vue d’ensemble/); assert.match(h, />CV</); assert.match(h, />Lettres</);
});
