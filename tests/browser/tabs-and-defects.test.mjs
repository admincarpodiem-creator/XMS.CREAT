import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openSite, wait } from './harness.mjs';

const cv = (id, title, extra = {}) => ({ id, title, level: 'debutant', template_id: 'deb-A', updated_at: '2026-01-01', content: { schemaVersion: 1, level: 'debutant', templateId: 'deb-A', identity: { firstName: 'Zoé', lastName: 'Martin', email: '', phone: '', city: '', photoDataUrl: '', showPhoto: false }, targetJob: { jobId: '', title: 'Vendeuse' }, summary: '', experiences: [], achievements: [], education: [], skills: [], qualities: [], languages: [], drivingLicence: [], mobility: '', interests: [], ...extra } });
const letter = (id, title) => ({ id, title, updated_at: '2026-01-02', resume_id: null, content: { schemaVersion: 1, level: 'debutant', target: { jobTitle: 'Vendeur', company: 'ACME', adText: '' }, templateId: 'd1', paragraphs: ['Bonjour.'] } });

test('onglet CV : la liste de mes CV, Nouveau CV et les exemples', async () => {
  const s = await openSite({ db: { resumes: [cv('a', 'CV vendeuse'), cv('b', 'CV caissière')], cover_letters: [] } });
  try {
    await s.go('#espace');
    await s.page.click('nav.sub a[href="#espace-cv"]'); await wait(500);
    const text = await s.page.evaluate(() => document.querySelector('#app').innerText);
    assert.match(text, /Mes CV/); assert.match(text, /CV vendeuse/); assert.match(text, /CV caissière/);
    assert.ok(await s.page.$('[data-act=new-cv]')); assert.ok(await s.page.$('[data-mode=examples]'));
    await s.page.click('[data-id=b] [data-act=open]'); await wait(400);
    assert.equal(await s.page.evaluate(() => JSON.parse(localStorage.getItem('xms.creat.draft')).remoteId), 'b');
  } finally { await s.browser.close(); }
});

test('onglet Lettres : la liste de mes lettres, Nouvelle lettre et les exemples', async () => {
  const s = await openSite({ db: { resumes: [], cover_letters: [letter('l1', 'Lettre ACME')] } });
  try {
    await s.go('#espace');
    await s.page.click('nav.sub a[href="#espace-lettres"]'); await wait(500);
    const text = await s.page.evaluate(() => document.querySelector('#app').innerText);
    assert.match(text, /Mes lettres/); assert.match(text, /Lettre ACME/);
    assert.ok(await s.page.$('[data-act=new-letter]')); assert.ok(await s.page.$('[data-act=examples]'));
  } finally { await s.browser.close(); }
});

test('recharger une page privée en étant connecté ne passe pas par la connexion', async () => {
  const s = await openSite({ authDelay: 200 });
  try {
    await s.page.addInitScript(() => { window.__hashes = []; addEventListener('hashchange', () => __hashes.push(location.hash)); });
    await s.go('#bilan', 800);
    assert.ok(!(await s.page.evaluate(() => __hashes)).includes('#connexion'));
    assert.equal(await s.page.evaluate(() => location.hash), '#bilan');
  } finally { await s.browser.close(); }
});

test('suppression refusée par le serveur : un message, et le document reste', async () => {
  const s = await openSite({ db: { resumes: [cv('a', 'CV A')], cover_letters: [] } });
  try {
    await s.go('#espace');
    await s.page.evaluate(() => { window.__FAIL = 'delete'; });
    await s.page.click('[data-id=a] .ws-more summary'); await s.page.click('[data-id=a] [data-act=del]'); await s.page.click('[data-id=a] [data-act=delok]'); await wait(300);
    assert.match(await s.page.evaluate(() => document.querySelector('#app').innerText), /impossible/i);
  } finally { await s.browser.close(); }
});

test('un CV ouvert puis renommé : le brouillon prend le nouveau nom', async () => {
  const s = await openSite({ db: { resumes: [cv('a', 'Ancien nom')], cover_letters: [] } });
  try {
    await s.go('#espace');
    await s.page.click('[data-id=a] [data-act=open]'); await wait(400);
    await s.go('#espace');
    await s.page.click('[data-id=a] .ws-more summary'); await s.page.click('[data-id=a] [data-act=ren]'); await s.page.fill('[data-id=a] input', 'Nouveau nom'); await s.page.click('[data-id=a] [data-act=renok]'); await wait(300);
    assert.equal(await s.page.evaluate(() => JSON.parse(localStorage.getItem('xms.creat.draft')).title), 'Nouveau nom');
  } finally { await s.browser.close(); }
});

test('une lettre renommée garde son nom après un nouvel enregistrement', async () => {
  const s = await openSite({ db: { resumes: [], cover_letters: [letter('l1', 'Ancien nom')] } });
  try {
    await s.go('#espace');
    await s.page.click('[data-id=l1] .ws-more summary'); await s.page.click('[data-id=l1] [data-act=ren]'); await s.page.fill('[data-id=l1] input', 'Ma lettre ACME'); await s.page.click('[data-id=l1] [data-act=renok]'); await wait(300);
    await s.page.click('[data-id=l1] [data-act=open]'); await wait(400);
    await s.page.click('#saveL'); await wait(300);
    assert.equal(await s.page.evaluate(() => __DB.cover_letters[0].title), 'Ma lettre ACME');
  } finally { await s.browser.close(); }
});

test('une mission déjà présente (ancienne apostrophe) n’est pas reproposée', async () => {
  const xp = [{ title: 'Garde d\'enfants', employer: 'Famille', city: '', start: '', end: '', missions: ["Aller chercher les enfants à l'école"] }];
  const s = await openSite({ db: { resumes: [cv('a', 'CV garde', { targetJob: { jobId: 'garde-enfants', title: 'Garde d\'enfants' }, experiences: xp })], cover_letters: [] } });
  try {
    await s.go('#espace');
    await s.page.click('[data-id=a] [data-act=open]'); await wait(400);
    await s.page.click('[data-mode=wizard]'); await wait(200);
    for (let i = 0; i < 6 && !(await s.page.$('[data-addm]')); i++) { await s.page.click('#next'); await wait(150); }
    const sugg = await s.page.$$eval('[data-addm]', b => b.map(x => x.dataset.v));
    assert.ok(sugg.length > 0, 'des suggestions sont affichées');
    assert.ok(!sugg.some(v => v.replace(/’/g, "'") === "Aller chercher les enfants à l'école"));
  } finally { await s.browser.close(); }
});

test('lettre de stage : bouton dédié, période dans l’objet, retour à une lettre d’emploi', async () => {
  const s = await openSite({ db: { resumes: [], cover_letters: [] } });
  try {
    await s.go('#espace-lettres', 600);
    await s.page.click('[data-act="new-stage"]'); await wait(300);
    assert.match(await s.page.textContent('h1.cv-h'), /demande de stage/);
    assert.equal(await s.page.locator('[data-kind="stage"][aria-pressed="true"]').count(), 1);
    await s.page.fill('#lj', 'Vendeuse'); await s.page.fill('#lp', 'du 6 janvier au 14 février 2027'); await wait(200);
    assert.match(await s.page.textContent('#lpv .obj'), /demande de stage – Vendeuse \(du 6 janvier au 14 février 2027\)/);
    await s.page.click('[data-kind="emploi"]'); await wait(300);
    assert.equal(await s.page.locator('#lp').count(), 0);
    assert.match(await s.page.textContent('#lpv .obj'), /candidature au poste de Vendeuse/);
    assert.deepEqual(s.errors, []);
  } finally { await s.browser.close(); }
});
