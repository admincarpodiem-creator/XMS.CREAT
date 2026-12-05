import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openSite } from './harness.mjs';

test('entretien : visiteur → renvoyé vers la connexion', async () => {
  const { browser, page, errors, go } = await openSite({ session: false });
  try {
    await go('#entretien', 900);
    assert.equal(await page.evaluate(() => location.hash), '#connexion');
    assert.equal(await page.locator('video.iv-video').count(), 0);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

for (const offer of ['Plus', 'Pro']) {
  test(`entretien : client ${offer} → trois vidéos, liens signés`, async () => {
    const { browser, page, errors, go } = await openSite();
    try {
      await page.addInitScript('window.__RPC = { has_paid_pass: true }');
      await go('#entretien', 900);
      const srcs = await page.$$eval('video.iv-video', vs => vs.map(v => v.getAttribute('src')));
      assert.equal(srcs.length, 3);
      srcs.forEach((s, i) => assert.match(s, new RegExp(`^https://stockage\\.test/entretiens/niveau-${i + 1}\\.mp4`)));
      assert.equal(await page.locator('.iv-locked').count(), 0);
      assert.deepEqual(errors, []);
    } finally { await browser.close(); }
  });
}

test('entretien : compte gratuit → trois vidéos verrouillées, invité à voir les offres', async () => {
  const { browser, page, errors, go } = await openSite();
  try {
    await go('#entretien', 900);
    assert.equal(await page.locator('video.iv-video').count(), 0);
    assert.equal(await page.locator('.iv-locked').count(), 3);
    assert.equal(await page.locator('.iv-lock a[href="#offres"]').count(), 3);
    assert.match(await page.textContent('nav.main'), /Entretien/);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});
