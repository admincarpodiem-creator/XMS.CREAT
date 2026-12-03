import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openSite, wait } from './harness.mjs';

const json = (body, status = 200) => ({ status, contentType: 'application/json', body: JSON.stringify(body) });
// Faux widget SumUp : affiche un bouton qui déclenche « success ».
const SDK = `window.SumUpCard={mount(o){const el=document.getElementById(o.id);el.innerHTML='<button id="fakePay">Valider la carte</button>';el.querySelector('#fakePay').onclick=()=>o.onResponse('success',{});window.__mounted=o.checkoutId}}`;

test('offres visibles sans compte', async () => {
  const { browser, page, errors, go } = await openSite({ session: false });
  try {
    await go('#offres');
    const t = await page.textContent('#app');
    for (const n of ['Essentiel', 'Plus', 'Pro', '2,90 €', '5,90 €']) assert.ok(t.includes(n), n);
    assert.equal(await page.locator('a[href="#paiement-plus"]').count(), 0);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('paiement Plus : cases obligatoires, widget, confirmation serveur', async () => {
  const calls = [];
  const { browser, page, errors, go } = await openSite({ api: async u => {
    calls.push(u.pathname);
    if (u.hostname === 'gateway.sumup.com') return { status: 200, contentType: 'text/javascript', body: SDK };
    if (u.pathname === '/api/paiement') return json({ checkoutId: 'chk_123456', amountCents: 290 });
    if (u.pathname === '/api/paiement/confirmer') return json({ status: 'PAID', offer: 'plus', ends_at: '2027-01-02T10:00:00Z' });
    return json({});
  } });
  try {
    await page.addInitScript("if(window.__SESSION)window.__SESSION.access_token='jeton-test'");
    await go('#paiement-plus');
    await page.click('#payStart');
    assert.match(await page.textContent('#payMsg'), /Cochez les deux cases/);
    assert.ok(!calls.includes('/api/paiement'));
    await page.check('#payCgv'); await page.check('#payWaiver');
    await page.click('#payStart');
    await page.waitForSelector('#fakePay');
    assert.equal(await page.evaluate(() => window.__mounted), 'chk_123456');
    await page.click('#fakePay');
    await page.waitForSelector('#payMsg .okmsg');
    assert.match(await page.textContent('#payMsg'), /pass Plus est actif jusqu’au 2 janvier 2027/);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('paiement fermé : message clair', async () => {
  const { browser, page, go } = await openSite({ api: async u => u.pathname === '/api/paiement' ? json({ error: 'Les offres payantes ouvrent très bientôt.' }, 503) : json({}) });
  try {
    await page.addInitScript("if(window.__SESSION)window.__SESSION.access_token='jeton-test'");
    await go('#paiement-pro');
    await page.check('#payCgv'); await page.check('#payWaiver'); await page.click('#payStart');
    await page.waitForFunction(() => /ouvrent très bientôt/.test(document.querySelector('#payMsg').textContent));
    assert.equal(await page.isDisabled('#payStart'), false);
  } finally { await browser.close(); }
});

test('mon compte : encart de l’offre', async () => {
  const { browser, page, errors, go } = await openSite({ api: async u => u.pathname === '/api/mon-offre' ? json({ offer: 'pro', ends_at: '2027-01-02T10:00:00Z', ai: { used: 2, limit: 200 } }) : json({}) });
  try {
    await page.addInitScript("if(window.__SESSION)window.__SESSION.access_token='jeton-test'");
    await go('#compte', 800);
    await page.waitForFunction(() => /Pro/.test(document.querySelector('#planBox').textContent));
    assert.match(await page.textContent('#planBox'), /Pro jusqu’au 2 janvier 2027[\s\S]*2 utilisées sur 200/);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('candidatures sans Pro : invitation, pas de formulaire', async () => {
  const { browser, page, errors, go } = await openSite({ db: { resumes: [], cover_letters: [], applications: [] } });
  try {
    await go('#candidatures', 800);
    assert.match(await page.textContent('#app'), /offre Pro/);
    assert.equal(await page.locator('#apForm').count(), 0);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('candidatures Pro : relance due, détails, suppression confirmée', async () => {
  const today = new Date().toISOString().slice(0, 10);
  const db = { resumes: [], cover_letters: [], applications: [
    { id: 'a1', company: 'Boulangerie Martin', job_title: 'Vendeur', status: 'envoyee', applied_on: '2026-11-20', follow_up_on: today, job_url: 'https://exemple.fr/offre', contact: 'Mme Durand', notes: 'Rappeler mardi' },
    { id: 'a2', company: 'Hôtel du Parc', job_title: null, status: 'entretien', applied_on: '2026-11-25', follow_up_on: null, job_url: null, contact: null, notes: null }
  ] };
  const { browser, page, errors, go } = await openSite({ db });
  try {
    await page.addInitScript('window.__RPC={has_pro:true}');
    await go('#candidatures', 900);
    const t = await page.textContent('#app');
    assert.match(t, /1 relance à faire : Boulangerie Martin/);
    assert.match(t, /À relancer/); assert.match(t, /Entretien : 1/);
    assert.equal(await page.locator('tr.ap-details[data-for="a1"]').isVisible(), false);
    await page.click('tr[data-id="a1"] [data-more]');
    assert.equal(await page.locator('tr.ap-details[data-for="a1"]').isVisible(), true);
    assert.equal(await page.inputValue('#apCt-a1'), 'Mme Durand');
    await page.click('tr[data-id="a2"] [data-del]');
    assert.equal(await page.textContent('tr[data-id="a2"] [data-del]'), 'Confirmer la suppression');
    assert.equal(await page.locator('tr[data-id="a2"]').count(), 1);
    if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT, fullPage: true });
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('mon compte : rappels de relance cochés par défaut, désactivables', async () => {
  const { browser, page, errors, go } = await openSite({ db: { resumes: [], cover_letters: [], profiles: [{ id: 'u', followup_emails: true, pass_emails: true }] }, api: async () => ({ status: 200, contentType: 'application/json', body: '{"offer":"pro","ends_at":"2027-01-01T00:00:00Z"}' }) });
  try {
    await go('#compte', 900);
    assert.equal(await page.isChecked('#followupMails'), true);
    await page.click('#followupMails'); await page.waitForTimeout(200);
    assert.equal(await page.evaluate(() => window.__DB.profiles[0].followup_emails), false);
    assert.match(await page.textContent('#followMsg'), /désactivé/);
    assert.equal(await page.isChecked('#passMails'), true);
    await page.click('#passMails'); await page.waitForTimeout(200);
    assert.equal(await page.evaluate(() => window.__DB.profiles[0].pass_emails), false);
    await go('#compte', 900);
    assert.equal(await page.isChecked('#followupMails'), false);
    assert.equal(await page.isChecked('#passMails'), false);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('analyse d’offre : enregistrée, revue, annonce réutilisée, suppression confirmée', async () => {
  const cv = { id: 'cv1', title: 'CV vendeur', level: 'experience', template_id: null, updated_at: '2026-12-01T10:00:00Z', content: { targetJob: { title: 'Vendeur' }, experiences: [], skills: ['Accueil'] } };
  const analysis = { score: 64, presents: ['Accueil client'], manquants: ['Encaissement'], conseils: ['Mettre en avant la caisse'] };
  const ad = 'Vendeur H/F — Boulangerie Martin\nCDI à Lyon, accueil des clients et encaissement, travail le samedi.';
  const { browser, page, errors, go } = await openSite({ db: { resumes: [cv], cover_letters: [], offer_analyses: [] }, api: async u => u.pathname === '/api/assist' ? { status: 200, contentType: 'application/json', body: JSON.stringify({ analysis, remaining: 150 }) } : { status: 200, contentType: 'application/json', body: '{"offer":"pro"}' } });
  try {
    await page.addInitScript('window.__RPC={has_pro:true}');
    await go('#espace-analyse', 900);
    assert.match(await page.textContent('#anSaved'), /enregistrées ici/);
    await page.fill('#anAd', ad);
    await page.click('#anGo');
    await page.waitForSelector('#anSaved .an-item');
    assert.match(await page.textContent('#anOut'), /Analyse enregistrée/);
    const row = await page.evaluate(() => window.__DB.offer_analyses[0]);
    assert.equal(row.title, 'Vendeur H/F — Boulangerie Martin'); assert.equal(row.score, 64); assert.equal(row.resume_title, 'CV vendeur');
    await page.fill('#anAd', '');
    await page.click('#anSaved .an-item summary');
    assert.match(await page.textContent('#anSaved .an-body'), /Encaissement/);
    await page.click('#anSaved [data-reuse]');
    assert.equal(await page.inputValue('#anAd'), ad);
    await page.click('#anSaved [data-del-an]');
    assert.equal(await page.textContent('#anSaved [data-del-an]'), 'Confirmer la suppression');
    await page.click('#anSaved [data-del-an]'); await wait(300);
    assert.equal(await page.locator('#anSaved .an-item').count(), 0);
    if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT, fullPage: true });
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('analyse d’offre sans Pro : prévenu tout de suite, bouton désactivé', async () => {
  const cv = { id: 'cv1', title: 'CV', updated_at: '2026-12-01T10:00:00Z', content: { experiences: [] } };
  const { browser, page, errors, go } = await openSite({ db: { resumes: [cv], cover_letters: [], offer_analyses: [] } });
  try {
    await go('#espace-analyse', 900);
    assert.match(await page.textContent('#sub'), /incluse dans l’offre Pro/);
    assert.equal(await page.isDisabled('#anGo'), true);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

test('candidatures après la fin du pass : consultables, non modifiables, suppression possible', async () => {
  const db = { resumes: [], cover_letters: [], applications: [{ id: 'a1', company: 'Hôtel du Parc', job_title: null, status: 'envoyee', applied_on: '2026-11-25', follow_up_on: null, job_url: null, contact: 'M. Roux', notes: 'Rappeler' }] };
  const { browser, page, errors, go } = await openSite({ db });
  try {
    await go('#candidatures', 900);
    assert.match(await page.textContent('#app'), /Hôtel du Parc/);
    assert.equal(await page.isDisabled('tr[data-id="a1"] select[data-field="status"]'), true);
    assert.equal(await page.isDisabled('tr[data-id="a1"] input[data-field="follow_up_on"]'), true);
    await page.click('tr[data-id="a1"] [data-more]');
    assert.equal(await page.isDisabled('#apCt-a1'), true);
    assert.equal(await page.inputValue('#apCt-a1'), 'M. Roux');
    assert.equal(await page.isDisabled('tr[data-id="a1"] [data-del]'), false);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});
