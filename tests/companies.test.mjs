import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadScripts } from './helpers/load.mjs';

const w = loadScripts(['assets/js/content.js', 'assets/js/companies.js'], { URL, URLSearchParams });
const C = w.XMS_COMPANIES;
const fixture = () => JSON.parse(readFileSync(new URL('./fixtures/entreprises.json', import.meta.url), 'utf8'));
const plain = x => JSON.parse(JSON.stringify(x));

test('codes d’activité : métier précis, secteur, inconnu', () => {
  assert.deepEqual(plain(C.nafFor('btp', 'electricien')), ['43.21A']);
  const btp = C.nafFor('btp'); assert.ok(btp.includes('43.21A') && btp.includes('41.20A'));
  assert.ok(C.nafFor('all', 'vendeur').includes('47.71Z'));
  assert.deepEqual(plain(C.nafFor('all')), []);
  assert.deepEqual(plain(C.nafFor('all', 'fleuriste-inconnu')), []);
  const all = ['vente', 'restauration', 'care', 'btp', 'proprete', 'logistique', 'administratif', 'informatique'].flatMap(s => C.nafFor(s));
  for (const code of all) assert.ok(C.NAF_LABELS[code], 'libellé manquant : ' + code);
});
test('localisation : code postal, département, ville, vide', () => {
  assert.deepEqual(plain(C.parseLocation('69003')), { code_postal: '69003' });
  assert.deepEqual(plain(C.parseLocation('Lyon 69003')), { code_postal: '69003' });
  assert.deepEqual(plain(C.parseLocation('2a')), { departement: '2A' });
  assert.deepEqual(plain(C.parseLocation('974')), { departement: '974' });
  assert.deepEqual(plain(C.parseLocation(' Bordeaux ')), { city: 'Bordeaux' });
  assert.equal(C.parseLocation(''), null);
});
test('URL de recherche', () => {
  const u = C.buildSearchUrl({ naf: ['43.21A'], place: { code_postal: '69003' }, page: 2 });
  for (const p of ['activite_principale=43.21A', 'code_postal=69003', 'etat_administratif=A', 'per_page=25', 'page=2', 'tranche_effectif_salarie=01%2C02'])
    assert.ok(u.includes(p), p);
  assert.ok(u.startsWith('https://recherche-entreprises.api.gouv.fr/search?'));
  const q = C.buildSearchUrl({ naf: [], q: 'fleuriste', place: { departement: '69' }, page: 1 });
  assert.ok(q.includes('q=fleuriste') && !q.includes('activite_principale'));
});
test('cartes : doublons retirés, tri par taille, siège si aucun établissement', () => {
  const cards = C.toCards(fixture(), { code_postal: '69003' });
  assert.equal(cards.length, 2);
  assert.equal(cards[0].name, 'GRANDE ELEC'); assert.equal(cards[0].address, '9 AVENUE B 75008 PARIS');
  assert.equal(cards[0].size, '20 à 49 salariés');
  assert.equal(cards[1].address, '1 RUE A 69003 LYON');
  assert.equal(cards[1].activity, C.NAF_LABELS['43.21A']);
  assert.equal(C.sizeLabel('12'), '20 à 49 salariés'); assert.equal(C.sizeLabel('53'), '500 salariés et plus'); assert.equal(C.sizeLabel('NN'), 'Effectif non précisé');
});
