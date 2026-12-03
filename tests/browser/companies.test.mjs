import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { openSite, wait } from './harness.mjs';

const fixture = fs.readFileSync(new URL('../fixtures/entreprises.json', import.meta.url), 'utf8');
const PAID = { access_token: 't', user: { id: 'u', email: 'a@b.c', user_metadata: { first_name: 'Léa' } } };
const json = body => ({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body });

test('entreprises : liste dans la page puis lettre préremplie', async () => {
  const seen = [];
  const { browser, page, errors, go } = await openSite({ session: PAID, api: async u => { seen.push(u.href); if (u.pathname === '/api/mon-offre') return json('{"offer":"plus"}'); return u.hostname.startsWith('geo') ? json('[{"nom":"Lyon","code":"69123","codesPostaux":["69003"]}]') : json(fixture); } });
  try {
    await go('#entreprises');
    await page.selectOption('#companySector', 'btp');
    await page.selectOption('#companyProfession', 'electricien');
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
  const { browser, page, errors, go } = await openSite({ api: async () => ({ status: 429, body: '' }) });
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
  const { browser, page, errors, go } = await openSite({ api: async u => { seen.push(u.href); if (u.hostname.startsWith('geo')) return json('[{"nom":"Lyon","code":"69123","codesPostaux":["69003"]}]'); if (u.pathname === '/api/mon-offre') return json('{"offer":"pro"}'); if (u.pathname === '/api/entreprises') return json(lbb); return json(fixture); } });
  try {
    await page.addInitScript("if(window.__SESSION)window.__SESSION.access_token='jeton-test'");
    await go('#entreprises');
    await page.selectOption('#companySector', 'btp');
    await page.selectOption('#companyProfession', 'electricien');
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

test('entreprises : on peut changer de métier après un premier choix (Plus)', async () => {
  const seen = [];
  const { browser, page, errors, go } = await openSite({ session: PAID, api: async u => { seen.push(u.href); if (u.pathname === '/api/mon-offre') return json('{"offer":"plus"}'); return u.hostname.startsWith('geo') ? json('[{"nom":"Lyon","code":"69123","codesPostaux":["69003"]}]') : json(fixture); } });
  try {
    await go('#entreprises');
    assert.equal(await page.isDisabled('#companyProfession'), false);
    assert.equal(await page.locator('#companyJobLock').count(), 0);
    await page.selectOption('#companyProfession', 'electricien');
    await page.selectOption('#companyProfession', 'plombier');
    assert.equal(await page.inputValue('#companyProfession'), 'plombier');
    await page.selectOption('#companyProfession', 'autre');
    assert.equal(await page.isVisible('#companyProfessionOther'), true);
    await page.fill('#companyProfessionOther', 'Peintre / Peintre');
    await page.selectOption('#companyProfession', 'electricien');
    assert.equal(await page.isVisible('#companyProfessionOther'), false);
    await page.selectOption('#companySector', 'btp');
    assert.equal(await page.inputValue('#companyProfession'), 'electricien');
    await page.selectOption('#companySector', 'vente');
    assert.equal(await page.inputValue('#companyProfession'), '');
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('entreprises : métier verrouillé en Essentiel, recherche par secteur possible', async () => {
  const seen = [];
  const { browser, page, errors, go } = await openSite({ session: PAID, api: async u => { seen.push(u.href); if (u.pathname === '/api/mon-offre') return json('{"offer":null}'); return u.hostname.startsWith('geo') ? json('[{"nom":"Lyon","code":"69123","codesPostaux":["69003"]}]') : json(fixture); } });
  try {
    await go('#entreprises');
    assert.equal(await page.isDisabled('#companyProfession'), true);
    assert.match(await page.textContent('#companyJobLock'), /Plus et Pro/);
    await page.selectOption('#companySector', 'btp');
    await page.fill('#companyLocation', 'Lyon');
    await page.click('#companySearchForm button[type=submit]');
    await page.waitForSelector('.company-card');
    assert.ok(seen.some(u => u.includes('activite_principale=') && u.includes('43.22A')));
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('entreprises : métiers et secteur concordent dans les deux sens', async () => {
  const { browser, page, errors, go } = await openSite({ session: PAID, api: async u => u.pathname === '/api/mon-offre' ? json('{"offer":"pro"}') : json('[]') });
  try {
    await go('#entreprises');
    assert.equal(await page.locator('#companyProfession optgroup').count(), 8);
    await page.selectOption('#companyProfession', 'cariste');
    assert.equal(await page.inputValue('#companySector'), 'logistique');
    assert.equal(await page.inputValue('#companyProfession'), 'cariste');
    const ids = await page.$$eval('#companyProfession option', o => o.map(x => x.value).filter(v => v && v !== 'autre'));
    assert.deepEqual(ids.sort(), ['cariste', 'chauffeur-livreur', 'magasinier', 'preparateur-commandes']);
    await page.selectOption('#companySector', 'care');
    const care = await page.$$eval('#companyProfession option', o => o.map(x => x.value).filter(v => v && v !== 'autre'));
    assert.deepEqual(care.sort(), ['aide-domicile', 'aide-soignant', 'ash', 'auxiliaire-vie', 'garde-enfants', 'infirmier']);
    assert.equal(await page.inputValue('#companyProfession'), '');
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});
