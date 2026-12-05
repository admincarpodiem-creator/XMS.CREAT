import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openSite, wait } from './harness.mjs';

const cv = { id: 'cv1', title: 'CV vendeur', level: 'intermediaire', template_id: 'int-A', updated_at: '2026-12-01T10:00:00Z',
  content: { schemaVersion: 1, level: 'intermediaire', templateId: 'int-A', identity: { firstName: 'Léa', lastName: 'Bernard', email: 'lea@exemple.fr', phone: '06 00 00 00 00', city: 'Lyon', photoDataUrl: '', showPhoto: false },
    targetJob: { jobId: '', title: 'Vendeuse' }, summary: 'Vendeuse souriante.', experiences: [{ title: 'Vendeuse', employer: 'Boutique', city: 'Lyon', start: '2021-01', end: '', missions: ['Accueil'] }], achievements: [], education: [{ title: 'Bac pro', school: 'Lycée', year: '2020' }],
    skills: ['Encaissement'], qualities: ['Souriante'], languages: [{ name: 'Anglais', level: 'Intermédiaire' }], drivingLicence: [], mobility: '', interests: ['Course'] } };
const site = offer => openSite({ db: { resumes: [structuredClone(cv)], cover_letters: [] }, api: async () => ({ status: 200, contentType: 'application/json', body: JSON.stringify({ offer }) }) });
const openTemplate = async (page, go) => { await go('#espace-cv', 900); await page.locator('[data-act="open"]').first().click(); await page.waitForSelector('[data-tpl]'); await wait(400); };

test('modèles premium sans pass : visibles, essayables, téléchargement verrouillé', async () => {
  const { browser, page, errors, go } = await site(null);
  try {
    await openTemplate(page, go);
    assert.equal(await page.locator('[data-tpl]').count(), 40); // 4 classiques du niveau + 8 des autres niveaux + 10 premium + 18 exclusifs Pro
    assert.match(await page.textContent('#app'), /Modèles premium/);
    assert.equal(await page.locator('#dl').count(), 1);
    await page.click('[data-tpl="int-P2"]'); await wait(200);
    assert.equal(await page.locator('#pv .L-E').count(), 1);
    assert.equal(await page.locator('#dl').count(), 0);
    assert.match(await page.textContent('#app'), /Disponible avec Plus/);
    assert.match(await page.textContent('.cust'), /Voir l’offre Pro/);
    assert.equal(await page.locator('[data-color]').count(), 0);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('modèles premium avec Plus : téléchargeables, personnalisation réservée à Pro', async () => {
  const { browser, page, errors, go } = await site('plus');
  try {
    await openTemplate(page, go);
    await page.click('[data-tpl="int-P1"]'); await wait(200);
    assert.equal(await page.locator('#pv .L-D').count(), 1);
    assert.equal(await page.locator('#dl').count(), 1);
    assert.doesNotMatch(await page.textContent('.tplpick >> nth=1'), /Plus/); // pas d'étiquette pour un client Plus
    assert.equal(await page.locator('[data-color]').count(), 0);
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('xms.creat.draft')).unlockedTpl), 'int-P1');
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('modèles exclusifs Pro : verrouillés pour Plus, téléchargeables avec Pro', async () => {
  for (const offer of ['plus', 'pro']) {
    const { browser, page, errors, go } = await site(offer);
    try {
      await openTemplate(page, go);
      assert.match(await page.textContent('#app'), /Modèles exclusifs/);
      await page.click('[data-tpl="int-X4"]'); await wait(200);
      assert.equal(await page.locator('#pv .L-Q').count(), 1);
      if (offer === 'plus') {
        assert.equal(await page.locator('#dl').count(), 0);
        assert.match(await page.textContent('#app'), /Disponible avec Pro/);
        assert.equal(await page.locator('[data-tpl="int-X4"] .badge-pro').count(), 1);
      } else {
        assert.equal(await page.locator('#dl').count(), 1);
        assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('xms.creat.draft')).unlockedTpl), 'int-X4');
      }
      assert.deepEqual(errors, []);
    } finally { await browser.close(); }
  }
});

test('personnalisation Pro : couleur, police, ordre, rubrique masquée, retour au modèle', async () => {
  const { browser, page, errors, go } = await site('pro');
  try {
    await openTemplate(page, go);
    await page.click('[data-color="#0e7c66"]'); await wait(150);
    assert.match(await page.getAttribute('#pv .cv', 'style'), /--c1:#0e7c66/);
    await page.click('[data-font="classique"]'); await wait(150);
    assert.match(await page.getAttribute('#pv .cv', 'style'), /Source Serif 4/);
    await page.uncheck('[data-show="interests"]'); await wait(150);
    assert.doesNotMatch(await page.textContent('#pv'), /Course/);
    const before = await page.locator('.cust-sec li').allTextContents();
    await page.click('[data-down="experiences"]'); await wait(150);
    const after = await page.locator('.cust-sec li').allTextContents();
    assert.notDeepEqual(before, after);
    const draft = await page.evaluate(() => JSON.parse(localStorage.getItem('xms.creat.draft')).custom);
    assert.equal(draft.c1, '#0e7c66'); assert.equal(draft.font, 'classique'); assert.deepEqual(draft.hidden, ['interests']);
    if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT, fullPage: true });
    await page.click('[data-reset]'); await wait(150);
    assert.match(await page.textContent('#pv'), /Course/);
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('xms.creat.draft')).custom), undefined);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('modèles faciles à trouver : bandeau sur Mes CV, raccourci depuis le brouillon et l’assistant', async () => {
  const { browser, page, errors, go } = await site(null);
  try {
    await go('#espace-cv', 700);
    assert.match(await page.textContent('.tpl-teaser'), /18 modèles exclusifs/);
    await page.evaluate(c => localStorage.setItem('xms.creat.draft', JSON.stringify(c)), cv.content);
    await page.reload(); await wait(900);
    await page.click('.resume-card [data-mode="template"]');
    await page.waitForSelector('[data-tpl="int-P1"]');
    await page.click('[data-mode="wizard"] >> nth=0'); await wait(300);
    await page.click('.cv-meta [data-mode="template"]');
    await page.waitForSelector('[data-tpl="int-P3"]');
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('assistant : niveau facultatif par compétence, enregistré et affiché en barres', async () => {
  const { browser, page, errors, go } = await site('pro');
  try {
    await go('#espace-cv', 600);
    await page.evaluate(c => localStorage.setItem('xms.creat.draft', JSON.stringify({ ...c, templateId: 'int-P4' })), cv.content);
    await page.reload(); await wait(900);
    await page.click('[data-act="resume"]'); await wait(300);
    for (let i = 0; i < 6 && !(await page.locator('.skill-levels').count()); i++) { await page.click('#next').catch(() => {}); await wait(200); }
    await page.click('.skill-levels summary');
    await page.selectOption('[data-level="Encaissement"]', '4'); await wait(150);
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('xms.creat.draft')).skillLevels.Encaissement), 4);
    await page.click('.cv-meta [data-mode="template"]'); await page.waitForSelector('#pv .L-G');
    assert.equal(await page.locator('#pv .p-bar').count() >= 1, true);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('classiques des autres niveaux : verrouillés avec Essentiel, téléchargeables avec Plus et Pro', async () => {
  for (const offer of [null, 'plus', 'pro']) {
    const { browser, page, errors, go } = await site(offer);
    try {
      await openTemplate(page, go);
      assert.match(await page.textContent('#app'), /Autres modèles classiques/);
      assert.equal(await page.locator('[aria-label="Modèles classiques des autres niveaux"] [data-tpl]').count(), 8);
      await page.click('[data-tpl="con-A"]'); await wait(200);
      assert.equal(await page.locator('[data-tpl="con-A"][aria-pressed="true"]').count(), 1);
      if (offer) {
        assert.equal(await page.locator('#dl').count(), 1);
        assert.equal(await page.locator('[data-tpl="con-A"] .badge-plus').count(), 0);
      } else {
        assert.equal(await page.locator('#dl').count(), 0);
        assert.match(await page.textContent('#app'), /Disponible avec Plus/);
        assert.equal(await page.locator('[data-tpl="con-A"] .badge-plus').count(), 1);
        await page.click('[data-tpl="int-B"]'); await wait(200);
        assert.equal(await page.locator('#dl').count(), 1);
      }
      assert.deepEqual(errors, []);
    } finally { await browser.close(); }
  }
});
