import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openSite, wait } from './harness.mjs';

const gtmCalls = page => { const seen = []; page.on('request', r => { if (r.url().includes('googletagmanager.com')) seen.push(r.url()); }); return seen; };

test('cookies : rien chez Google avant l’accord, GTM après « Accepter », choix gardé', async () => {
  const { browser, page, errors, go } = await openSite({ session: false });
  try {
    const seen = gtmCalls(page);
    await go('#accueil');
    await page.waitForSelector('#cookieBanner');
    assert.equal(seen.length, 0);
    assert.equal(await page.evaluate(() => window.dataLayer.some(e => e[0] === 'consent' && e[1] === 'default' && e[2].analytics_storage === 'denied')), true);
    await page.click('#cookieBanner [data-consent="granted"]');
    await wait(200);
    assert.ok(seen.some(u => u.includes('id=GTM-NBK53HCM')));
    assert.equal(await page.locator('#cookieBanner').count(), 0);
    await go('#accueil');
    assert.equal(await page.locator('#cookieBanner').count(), 0);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('cookies : « Refuser » ne charge rien, le lien Cookies rouvre le choix', async () => {
  const { browser, page, errors, go } = await openSite({ session: false });
  try {
    const seen = gtmCalls(page);
    await go('#accueil');
    await page.click('#cookieBanner [data-consent="denied"]');
    await go('#accueil');
    assert.equal(await page.locator('#cookieBanner').count(), 0);
    assert.equal(seen.length, 0);
    await page.click('footer [data-cookie-settings]');
    await page.waitForSelector('#cookieBanner');
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('cookies : bandeau aussi sur les pages SEO', async () => {
  const { browser, page, errors, go } = await openSite({ session: false });
  try {
    await page.goto('http://xms.test/cv/'); await wait(300);
    await page.waitForSelector('#cookieBanner');
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});
