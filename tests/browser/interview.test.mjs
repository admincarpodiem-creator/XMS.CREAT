import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openSite } from './harness.mjs';

test('entretien : visiteur → niveau 1 lisible, niveaux 2 et 3 verrouillés', async () => {
  const { browser, page, errors, go } = await openSite({ session: false });
  try {
    await go('#entretien', 900);
    assert.equal(await page.locator('video.iv-video').count(), 1);
    assert.match(await page.getAttribute('video.iv-video', 'src'), /entretiens-public\/niveau-1\.mp4$/);
    assert.equal(await page.locator('.iv-locked').count(), 2);
    assert.equal(await page.locator('.iv-lock a[href="#connexion"]').count(), 2);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('entretien : client Pro → trois vidéos, liens signés pour les niveaux 2 et 3', async () => {
  const { browser, page, errors, go } = await openSite();
  try {
    await page.addInitScript('window.__RPC = { has_pro: true }');
    await go('#entretien', 900);
    const srcs = await page.$$eval('video.iv-video', vs => vs.map(v => v.getAttribute('src')));
    assert.equal(srcs.length, 3);
    assert.match(srcs[1], /^https:\/\/stockage\.test\/entretiens\/niveau-2\.mp4/);
    assert.match(srcs[2], /^https:\/\/stockage\.test\/entretiens\/niveau-3\.mp4/);
    assert.equal(await page.locator('.iv-locked').count(), 0);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('entretien : compte sans Pro → invité à voir les offres', async () => {
  const { browser, page, errors, go } = await openSite();
  try {
    await go('#entretien', 900);
    assert.equal(await page.locator('.iv-locked').count(), 2);
    assert.equal(await page.locator('.iv-lock a[href="#offres"]').count(), 2);
    assert.match(await page.textContent('nav.main'), /Entretien/);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});
