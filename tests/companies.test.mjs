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

const ok = body => ({ ok: true, status: 200, json: async () => body });
const fakeFetch = responses => { const urls = []; const f = async u => { urls.push(u); const r = responses.shift(); if (r instanceof Error) throw r; return r; }; f.urls = urls; return f; };
const rejectsKind = (p, kind) => assert.rejects(p, e => e.kind === kind);

test('ville : commune trouvée puis recherche par code commune', async () => {
  const f = fakeFetch([ok([{ nom: 'Lyon', code: '69123', codesPostaux: ['69001', '69003'] }]), ok(fixture())]);
  const r = await C.search({ sectorId: 'btp', jobId: 'electricien', profession: 'Électricien', location: 'Lyon' }, f);
  assert.ok(f.urls[0].startsWith('https://geo.api.gouv.fr/communes?'));
  assert.ok(f.urls[1].includes('code_postal=69001%2C69003'));
  assert.equal(r.placeLabel, 'Lyon'); assert.equal(r.total, 3); assert.equal(r.totalPages, 1); assert.equal(r.cards.length, 2);
});
test('ville introuvable', () => rejectsKind(C.search({ sectorId: 'btp', location: 'Lyonn' }, fakeFetch([ok([])])), 'place-not-found'));
test('service indisponible ou limite atteinte', async () => {
  await rejectsKind(C.search({ sectorId: 'btp', location: '69003' }, fakeFetch([{ ok: false, status: 429 }])), 'network');
  await rejectsKind(C.search({ sectorId: 'btp', location: '69003' }, fakeFetch([new Error('hors ligne')])), 'network');
});
test('ni secteur ni métier', () => rejectsKind(C.search({ sectorId: 'all', profession: '', location: '69003' }, fakeFetch([])), 'empty-query'));
test('métier libre inconnu : recherche texte', async () => {
  const f = fakeFetch([ok({ results: [], total_results: 0, total_pages: 0 })]);
  const r = await C.search({ sectorId: 'all', profession: 'fleuriste', location: '69' }, f);
  assert.ok(f.urls[0].includes('q=fleuriste') && f.urls[0].includes('departement=69'));
  assert.equal(r.cards.length, 0);
});

test('carte : nom échappé, bouton lettre, lien plan', () => {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const h = C.cardHtml({ siret: '1', name: 'A<b>&C', address: '1 RUE X 69003 LYON', activity: 'Plomberie', size: '3 à 5 salariés' }, esc);
  assert.ok(h.includes('A&lt;b&gt;&amp;C') && !h.includes('A<b>'));
  assert.ok(h.includes('data-letter="1"'));
  assert.ok(h.includes('https://www.openstreetmap.org/search?query=1%20RUE%20X%2069003%20LYON'));
});

test('établissement local fermé : entreprise écartée', () => {
  const json = { results: [{ siren: '3', nom_complet: 'FERMEE ICI', tranche_effectif_salarie: '32', siege: { siret: '33', adresse: 'PARIS', code_postal: '75008' }, matching_etablissements: [{ siret: '31', adresse: 'LYON', code_postal: '69007', etat_administratif: 'F' }] }] };
  assert.equal(C.toCards(json, { code_postal: '69007' }).length, 0);
});

// --- La Bonne Boîte ---
const lbbBody = { hits: 30, page: 1, pageSize: 25, items: [
  { siret: '40989907700245', company_name: 'INEO NUCLEAIRE', office_name: '', naf_label: 'Travaux d’installation électrique', headcount_min: 50, headcount_max: 99, city: 'Lyon', postcode: '69007', is_high_potential: true },
  { siret: '12345678900011', company_name: 'PETIT ARTISAN', office_name: 'AGENCE LYON', naf_label: 'Travaux d’installation électrique', headcount_min: 1, headcount_max: 2, city: 'Lyon', postcode: '69003', is_high_potential: false }
] };
const geoLyon = ok([{ nom: 'Lyon', code: '69123', codesPostaux: ['69003'] }]);
const token = async () => 'jeton';

test('codes métier France Travail : métier, secteur, inconnu', () => {
  assert.deepEqual(plain(C.romeFor('btp', 'electricien')), ['F1602']);
  const btp = C.romeFor('btp'); assert.ok(btp.includes('F1602') && btp.includes('F1703'));
  assert.ok(C.romeFor('all', 'vendeur').length > 0);
  assert.deepEqual(plain(C.romeFor('all')), []);
  for (const id of ['vendeur','caissier','serveur','aide-domicile','agent-entretien','macon','cariste','secretaire','aide-soignant','developpeur-web']) assert.ok(C.romeFor('all', id).length, id);
});
test('cartes La Bonne Boîte : ordre conservé, badge, taille', () => {
  const cards = C.lbbCards(lbbBody);
  assert.equal(cards.length, 2); assert.equal(cards[0].name, 'INEO NUCLEAIRE'); assert.equal(cards[0].hiring, true);
  assert.equal(cards[0].size, '50 à 99 salariés'); assert.equal(cards[0].address, '69007 Lyon');
  assert.equal(cards[1].name, 'PETIT ARTISAN — AGENCE LYON'); assert.equal(cards[1].size, '1 à 2 salariés');
});
test('recherche : La Bonne Boîte en premier', async () => {
  const f = fakeFetch([geoLyon, ok(lbbBody)]);
  const r = await C.search({ sectorId: 'btp', jobId: 'electricien', location: 'Lyon' }, f, { getToken: token });
  assert.equal(r.source, 'lbb'); assert.equal(r.total, 30); assert.equal(r.totalPages, 2);
  assert.ok(f.urls[1].startsWith('/api/entreprises?') && f.urls[1].includes('rome=F1602') && f.urls[1].includes('citycode=69123'));
});
test('recherche : code postal → commune pour La Bonne Boîte', async () => {
  const f = fakeFetch([geoLyon, ok(lbbBody)]);
  await C.search({ sectorId: 'btp', jobId: 'electricien', location: '69003' }, f, { getToken: token });
  assert.ok(f.urls[0].includes('codePostal=69003')); assert.ok(f.urls[1].includes('citycode=69123'));
});
test('recherche : La Bonne Boîte indisponible ou vide → annuaire', async () => {
  const f1 = fakeFetch([geoLyon, { ok: false, status: 502 }, ok(fixture())]);
  const r1 = await C.search({ sectorId: 'btp', jobId: 'electricien', location: 'Lyon' }, f1, { getToken: token });
  assert.equal(r1.source, 'annuaire'); assert.ok(f1.urls[2].startsWith('https://recherche-entreprises.api.gouv.fr/'));
  const f2 = fakeFetch([geoLyon, ok({ hits: 0, items: [] }), ok(fixture())]);
  assert.equal((await C.search({ sectorId: 'btp', jobId: 'electricien', location: 'Lyon' }, f2, { getToken: token })).source, 'annuaire');
});
test('recherche : département ou sans session → annuaire directement', async () => {
  const f = fakeFetch([ok(fixture())]);
  assert.equal((await C.search({ sectorId: 'btp', jobId: 'electricien', location: '69' }, f, { getToken: token })).source, 'annuaire');
  const g = fakeFetch([geoLyon, ok(fixture())]);
  assert.equal((await C.search({ sectorId: 'btp', jobId: 'electricien', location: 'Lyon' }, g, { getToken: async () => null })).source, 'annuaire');
});
test('page suivante : même source', async () => {
  const f = fakeFetch([geoLyon, ok({ ...lbbBody, page: 2 })]);
  const r = await C.search({ sectorId: 'btp', jobId: 'electricien', location: 'Lyon', page: 2, source: 'lbb' }, f, { getToken: token });
  assert.ok(f.urls[1].includes('page=2')); assert.equal(r.source, 'lbb');
});
test('carte : badge recrute souvent et plan avec le nom', () => {
  const esc = s => String(s ?? '');
  const h = C.cardHtml({ siret: '1', name: 'INEO', address: '69007 Lyon', mapQuery: 'INEO 69007 Lyon', activity: 'x', size: 'y', hiring: true }, esc);
  assert.ok(h.includes('Recrute souvent')); assert.ok(h.includes('query=INEO%2069007%20Lyon'));
});
