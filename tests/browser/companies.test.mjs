import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { openSite, wait } from './harness.mjs';

const fixture = fs.readFileSync(new URL('../fixtures/entreprises.json', import.meta.url), 'utf8');
const json = body => ({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body });

test('entreprises : liste dans la page puis lettre préremplie', async () => {
  const seen = [];
  const { browser, page, errors, go } = await openSite({ api: async u => { seen.push(u.href); return u.hostname.startsWith('geo') ? json('[{"nom":"Lyon","code":"69123","codesPostaux":["69003"]}]') : json(fixture); } });
  try {
    await go('#entreprises');
    await page.selectOption('#companySector', 'btp');
    await page.fill('#companyProfession', 'Électricien / Électricienne');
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
