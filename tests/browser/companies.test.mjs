import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { openSite, wait } from './harness.mjs';
// La recherche d'entreprises est réservée aux offres Plus et Pro : ces scénarios ont un pass Plus.
const plus = fn => async (u, r) => u.pathname === '/api/mon-offre' ? { status: 200, body: '{"offer":"plus"}', contentType: 'application/json' } : fn(u, r);

const fixture = fs.readFileSync(new URL('../fixtures/entreprises.json', import.meta.url), 'utf8');
const json = body => ({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body });

test('entreprises : liste dans la page puis lettre préremplie', async () => {
  const seen = [];
  const { browser, page, errors, go } = await openSite({ api: plus(async u => { seen.push(u.href); return u.hostname.startsWith('geo') ? json('[{"nom":"Lyon","code":"69123","codesPostaux":["69003"]}]') : json(fixture); }) });
  try {
    await go('#entreprises');
    await page.selectOption('#companySector', 'btp');
    await page.selectOption('#companyJob', 'electricien');
    await page.fill('#companyLocation', 'Lyon');
    await page.click('#companySearchForm button[type=submit]');
    await page.waitForSelector('.company-card');
    assert.equal(await page.locator('.company-card').count(), 2);
    assert.ok(seen.some(u => u.includes('activite_principale=43.21A') && u.includes('code_postal=69003')));
    await page.locator('[data-letter]').first().click();
    await wait(600);
    assert.equal(new URL(page.url()).hash, '#espace-lettres');
    assert.equal(await page.inputValue('#lc'), 'GRANDE ELEC');
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('entreprises : service indisponible → message et lien de secours', async () => {
  const { browser, page, errors, go } = await openSite({ api: plus(async () => ({ status: 429, body: '' })) });
  try {
    await go('#entreprises');
    await page.selectOption('#companySector', 'vente');
    await page.fill('#companyLocation', '69003');
    await page.click('#companySearchForm button[type=submit]');
    await page.waitForSelector('#companySearchResults a[href*="google.com/maps"]');
    assert.match(await page.textContent('#companySearchResults'), /ne répond pas/);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('entreprises : La Bonne Boîte en premier, avec badge', async () => {
  const seen = [];
  const lbb = JSON.stringify({ hits: 1, page: 1, pageSize: 25, items: [{ siret: '40989907700245', company_name: 'INEO NUCLEAIRE', office_name: '', naf_label: 'Installation électrique', headcount_min: 50, headcount_max: 99, city: 'Lyon', postcode: '69007', is_high_potential: true }] });
  const { browser, page, errors, go } = await openSite({ api: plus(async u => { seen.push(u.href); if (u.hostname.startsWith('geo')) return json('[{"nom":"Lyon","code":"69123","codesPostaux":["69003"]}]'); if (u.pathname === '/api/entreprises') return json(lbb); return json(fixture); }) });
  try {
    await page.addInitScript("if(window.__SESSION)window.__SESSION.access_token='jeton-test'");
    await go('#entreprises');
    await page.selectOption('#companySector', 'btp');
    await page.selectOption('#companyJob', 'electricien');
    await page.fill('#companyLocation', 'Lyon');
    await page.click('#companySearchForm button[type=submit]');
    await page.waitForSelector('.company-card');
    assert.equal(await page.locator('.company-card').count(), 1);
    assert.match(await page.textContent('.company-card'), /INEO NUCLEAIRE.*Recrute souvent/s);
    assert.match(await page.textContent('#companySearchResults'), /La Bonne Boîte/);
    assert.ok(seen.some(u => u.includes('/api/entreprises?') && u.includes('rome=F1602') && u.includes('citycode=69123')));
    assert.ok(!seen.some(u => u.includes('recherche-entreprises')));
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('entreprises : garder, retrouver en haut de page, retirer ; recherche mémorisée', async () => {
  const { browser, page, errors, go } = await openSite({ api: plus(async u => u.hostname.startsWith('geo') ? json('[{"nom":"Lyon","code":"69123","codesPostaux":["69003"]}]') : json(fixture)) });
  try {
    await go('#entreprises');
    assert.match(await page.textContent('#companySaved'), /Garder/);
    await page.selectOption('#companySector', 'btp');
    await page.selectOption('#companyJob', 'electricien');
    await page.fill('#companyLocation', 'Lyon');
    await page.click('#companySearchForm button[type=submit]');
    await page.waitForSelector('#companySearchResults [data-keep]');
    await page.locator('#companySearchResults [data-keep]').first().click();
    await page.waitForSelector('#companySaved .company-card-saved');
    assert.equal(await page.textContent('#companySearchResults [data-keep] >> nth=0'), 'Gardée ✓');
    assert.equal(await page.locator('#companySaved .company-card').count(), 1);
    assert.match(await page.textContent('#companySaved'), /GRANDE ELEC/);
    assert.match(await page.textContent('#companySaved'), /Fiche officielle/);
    const row = await page.evaluate(() => window.__DB.saved_companies[0]);
    assert.equal(row.name, 'GRANDE ELEC'); assert.equal(row.job, 'Électricien / Électricienne');
    await page.click('#companySaved [data-unkeep]');
    await wait(300);
    assert.equal(await page.locator('#companySaved .company-card').count(), 0);
    await go('#entreprises');
    assert.equal(await page.inputValue('#companyLocation'), 'Lyon');
    assert.equal(await page.inputValue('#companySector'), 'btp');
    assert.equal(await page.inputValue('#companyJob'), 'electricien');
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('entreprises sans pass : les entreprises gardées restent visibles', async () => {
  const { browser, page, errors, go } = await openSite({ db: { resumes: [], cover_letters: [], saved_companies: [{ id: 's1', siret: '12345678900012', name: 'Boulangerie Martin', address: '69007 Lyon', activity: 'Boulangerie', size: '3 à 5 salariés', hiring: false, job: 'Vendeur', created_at: '2026-12-01T10:00:00Z' }] }, api: async () => ({ status: 200, contentType: 'application/json', body: '{"offer":null}' }) });
  try {
    await go('#entreprises', 900);
    assert.match(await page.textContent('#app'), /Offres Plus et Pro/);
    assert.match(await page.textContent('#companySaved'), /Boulangerie Martin/);
    assert.match(await page.textContent('#companySaved'), /restent consultables/);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('entreprises : le choix du secteur filtre les métiers proposés ; « Autre métier » permet de saisir', async () => {
  const seen = [];
  const { browser, page, errors, go } = await openSite({ api: plus(async u => { seen.push(u.href); return u.hostname.startsWith('geo') ? json('[{"nom":"Lyon","code":"69123","codesPostaux":["69003"]}]') : json(fixture); }) });
  try {
    await go('#entreprises');
    const labels = async () => (await page.locator('#companyJob option').allTextContents()).filter(t => !/Choisissez|Tous les métiers|Autre métier/.test(t));
    assert.equal((await labels()).length, 31);
    assert.ok(await page.locator('#companyJob optgroup').count() >= 8);
    await page.selectOption('#companySector', 'restauration');
    assert.deepEqual(await labels(), ['Serveur / Serveuse', 'Commis de cuisine', 'Cuisinier / Cuisinière', 'Plongeur / Plongeuse', 'Équipier / Équipière en restauration rapide']);
    await page.selectOption('#companyJob', 'cuisinier');
    await page.selectOption('#companySector', 'btp');
    assert.equal(await page.inputValue('#companyJob'), '');          // métier d'un autre secteur : remis à zéro
    assert.ok((await labels()).includes('Plombier / Plombière'));
    assert.equal(await page.isHidden('#companyProfession'), true);
    await page.selectOption('#companyJob', '__autre');
    assert.equal(await page.isVisible('#companyProfession'), true);
    await page.fill('#companyProfession', 'Carreleur');
    await page.fill('#companyLocation', 'Lyon');
    await page.click('#companySearchForm button[type=submit]');
    await page.waitForSelector('.company-card');
    assert.ok(seen.some(u => u.includes('activite_principale=41.20A')));  // secteur BTP utilisé pour un métier libre
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});
