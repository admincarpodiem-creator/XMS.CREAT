import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openSite, wait } from './harness.mjs';

const letterRow = (id, extra = {}) => ({ id, title: 'Lettre Vendeur — ACME', updated_at: '2026-01-02', resume_id: null, content: { schemaVersion: 1, level: 'debutant', target: { jobTitle: 'Vendeur', company: 'ACME', adText: '' }, templateId: 'd1', paragraphs: ['Ancien paragraphe ACME'], ...extra } });
const cvRow = (id, title, first) => ({ id, title, level: 'intermediaire', template_id: 'int-B', updated_at: '2026-01-01', content: { schemaVersion: 1, level: 'intermediaire', templateId: 'int-B', identity: { firstName: first, lastName: 'Dupont', email: '', phone: '', city: 'Lyon', photoDataUrl: '', showPhoto: false }, targetJob: { jobId: '', title: 'Comptable' }, summary: '', experiences: [], achievements: [], education: [], skills: [], qualities: [], languages: [], drivingLicence: [], mobility: '', interests: [] } });

test('quitter l’espace pendant son chargement : l’écran suit l’adresse', async () => {
  const s = await openSite({ delay: 400 });
  try {
    await s.go('#espace', 100);
    await s.page.evaluate(() => { location.hash = '#bilan'; });
    await wait(900);
    assert.equal(await s.page.evaluate(() => location.hash), '#bilan');
    assert.ok(!(await s.page.evaluate(() => document.querySelector('#app').innerText)).includes('Bonjour'));
  } finally { await s.browser.close(); }
});

test('Nouveau CV ne réutilise pas la lettre ouverte avant', async () => {
  const s = await openSite({ db: { resumes: [], cover_letters: [letterRow('l1')] } });
  try {
    await s.go('#espace');
    await s.page.click('[data-id=l1] .doc-actions [data-act=open]'); await wait(400);
    await s.go('#espace');
    await s.page.click('.ws-head [data-act=new-cv]'); await wait(300);
    await s.page.click('[data-level=debutant]'); await wait(200);
    await s.page.evaluate(() => { location.hash = '#espace-lettres'; }); await wait(400);
    await s.page.click('[data-act=new-letter]'); await wait(300);
    assert.notEqual(await s.page.inputValue('#p0'), 'Ancien paragraphe ACME');
    await s.page.click('#saveL'); await wait(300);
    const rows = await s.page.evaluate(() => __DB.cover_letters.map(l => l.content.paragraphs[0]));
    assert.ok(rows.includes('Ancien paragraphe ACME'), 'la lettre enregistrée n’a pas été écrasée');
    assert.equal(rows.length, 2);
  } finally { await s.browser.close(); }
});

test('lettre sans CV : ses propres coordonnées, sans rattachement à un autre CV', async () => {
  const s = await openSite({ db: { resumes: [cvRow('r1', 'CV Jean', 'Jean')], cover_letters: [letterRow('l1', { sender: { firstName: 'Marie', lastName: 'Sender', city: '' } })] } });
  try {
    await s.go('#espace');
    await s.page.click('[data-id=r1] .doc-actions [data-act=open]'); await wait(400);
    await s.go('#espace');
    await s.page.click('[data-id=l1] .doc-actions [data-act=open]'); await wait(400);
    const pv = await s.page.evaluate(() => document.querySelector('#lpv').innerText);
    assert.ok(pv.includes('Marie Sender')); assert.ok(!pv.includes('Jean'));
    await s.page.click('#saveL'); await wait(300);
    assert.equal(await s.page.evaluate(() => __DB.cover_letters.find(l => l.id === 'l1').resume_id), null);
  } finally { await s.browser.close(); }
});

test('Nouvelle lettre est vierge même si un CV est ouvert', async () => {
  const s = await openSite({ db: { resumes: [cvRow('r1', 'CV Jean', 'Jean')], cover_letters: [] } });
  try {
    await s.go('#espace');
    await s.page.click('[data-id=r1] .doc-actions [data-act=open]'); await wait(400);
    await s.go('#espace');
    await s.page.click('.ws-head [data-act=new-letter]'); await wait(400);
    assert.equal(await s.page.inputValue('#p0'), '');
  } finally { await s.browser.close(); }
});

test('lien d’e-mail expiré : page de connexion avec un message', async () => {
  const s = await openSite({ session: false });
  try {
    await s.go('#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired', 600);
    const text = await s.page.evaluate(() => document.querySelector('#app').innerText);
    assert.match(text, /invalide ou expiré/);
    assert.ok(!(await s.page.evaluate(() => location.hash)).includes('error'));
  } finally { await s.browser.close(); }
});

test('connecté qui recharge l’accueil : envoyé vers l’espace de travail', async () => {
  const s = await openSite({ authDelay: 150 });
  try {
    await s.go('#accueil', 800);
    assert.equal(await s.page.evaluate(() => location.hash), '#espace');
  } finally { await s.browser.close(); }
});

test('renommer deux documents : chacun garde son nouveau titre', async () => {
  const s = await openSite({ db: { resumes: [cvRow('a', 'A', 'X'), cvRow('b', 'B', 'Y')], cover_letters: [] } });
  try {
    await s.go('#espace');
    await s.page.click('[data-id=a] .ws-more summary'); await s.page.click('[data-id=a] [data-act=ren]'); await s.page.click('[data-id=b] .ws-more summary'); await s.page.click('[data-id=b] [data-act=ren]');
    await s.page.fill('[data-id=b] input', 'NEWB'); await s.page.click('[data-id=b] [data-act=renok]'); await wait(300);
    assert.deepEqual(await s.page.evaluate(() => __DB.resumes.map(r => r.title).sort()), ['A', 'NEWB']);
  } finally { await s.browser.close(); }
});

test('brouillon existant : reprise à l’étape, modèle conservé', async () => {
  const s = await openSite({ db: { resumes: [], cover_letters: [] } });
  try {
    await s.go('#accueil', 100);
    await s.page.evaluate(r => localStorage.setItem('xms.creat.draft', JSON.stringify(r)), { ...cvRow('x', 't', 'Zoé').content, templateId: 'int-C' });
    await s.page.goto('http://xms.test/#assistant'); await s.page.reload(); await wait(800); // vrai rechargement : le brouillon est relu
    assert.equal(await s.page.evaluate(() => location.hash), '#espace-cv');
    await s.page.click('[data-act=resume]'); await wait(300);
    assert.ok(await s.page.$('#stepForm'), 'éditeur ouvert sur une étape');
    assert.equal(await s.page.evaluate(() => JSON.parse(localStorage.getItem('xms.creat.draft')).templateId), 'int-C');
  } finally { await s.browser.close(); }
});

test('choix du niveau : lien vers les exemples de CV', async () => {
  const s = await openSite();
  try {
    await s.go('#espace');
    await s.page.click('.ws-head [data-act=new-cv]'); await wait(300);
    assert.ok(await s.page.$('[data-mode=examples]'));
  } finally { await s.browser.close(); }
});

test('bilan sans compte : renvoyé vers la connexion', async () => {
  const s = await openSite({ session: false });
  try {
    await s.go('#bilan', 800);
    assert.equal(await s.page.evaluate(() => location.hash), '#connexion');
    assert.deepEqual(s.errors, []);
  } finally { await s.browser.close(); }
});

test('bilan avec un compte de bout en bout', async () => {
  const s = await openSite();
  try {
    await s.go('#bilan', 800);
    assert.equal(await s.page.evaluate(() => location.hash), '#bilan');
    const n = await s.page.locator('fieldset.career-question').count();
    for (let i = 0; i < n; i++) await s.page.locator(`input[name="career-${i}"]`).first().check();
    await s.page.click('#careerSubmit');
    await wait(300);
    assert.match(await s.page.locator('#app').innerText(), /Vos pistes à explorer/);
    assert.deepEqual(s.errors, []);
  } finally { await s.browser.close(); }
});

test('page CV lisible à 360 px', async () => {
  const { execFileSync } = await import('node:child_process');
  execFileSync('node', ['scripts/build-seo.mjs'], { cwd: new URL('../../', import.meta.url) });
  const s = await openSite({ session: false, viewport: { width: 360, height: 740 } });
  try {
    await s.go('cv/vendeur/', 300);
    assert.equal(await s.page.locator('h1').count(), 1);
    assert.ok(await s.page.evaluate(() => document.documentElement.scrollWidth <= 360));
  } finally { await s.browser.close(); }
});

test('admin : lien Admin, accès de test et liste des membres', async () => {
  const posts = [];
  const api = async (u) => {
    if (u.pathname === '/api/mon-offre') return { body: JSON.stringify({ offer: null, ai: { used: 0, limit: 3 }, salesOpen: true }), contentType: 'application/json' };
    if (u.pathname === '/api/admin/membres') return { body: JSON.stringify({ total: 1, page: 1, pageSize: 50, members: [{ id: '22222222-2222-4222-8222-222222222222', email: 'lea@x.fr', first_name: 'Léa', created_at: '2026-12-01T10:00:00Z', offer: null, ends_at: null, resumes: 2, letters: 1, ai: 3, banned_until: null }] }), contentType: 'application/json' };
    if (u.pathname === '/api/admin/mon-acces') { posts.push(u.pathname); return { body: JSON.stringify({ offer: 'pro' }), contentType: 'application/json' }; }
    return { status: 404, body: '{}' };
  };
  const s = await openSite({ session: { access_token: 't', user: { id: '11111111-1111-4111-8111-111111111111', email: 'admintech@xms-creat.fr', app_metadata: { role: 'admin' }, user_metadata: { first_name: 'Anthony' } } }, api });
  try {
    await s.go('#admin', 1200);
    assert.equal(await s.page.locator('header a[href="#admin"]').count(), 1);
    const text = await s.page.locator('#app').innerText();
    assert.match(text, /Mon accès de test/); assert.match(text, /lea@x\.fr/);
    await s.page.click('[data-test-plan="pro"]');
    await wait(600);
    assert.deepEqual(posts, ['/api/admin/mon-acces']);
    assert.deepEqual(s.errors, []);
  } finally { await s.browser.close(); }
});

test('membre ordinaire sur #admin : accès réservé, pas de lien Admin', async () => {
  const api = async () => ({ status: 403, body: JSON.stringify({ error: 'Accès réservé.' }), contentType: 'application/json' });
  const s = await openSite({ api });
  try {
    await s.go('#admin', 1000);
    assert.equal(await s.page.locator('header a[href="#admin"]').count(), 0);
    assert.match(await s.page.locator('#app').innerText(), /Accès réservé/);
  } finally { await s.browser.close(); }
});

test('mesure anonyme : un signal par page vue, une seule par redirection', async () => {
  const hits = [];
  const api = async (u, req) => { if (u.pathname === '/api/v') hits.push(JSON.parse(req.postData() || '{}').p); return { status: 204, body: '' }; };
  const s = await openSite({ session: false, api });
  try {
    await s.go('', 600);
    await s.go('#offres', 600);
    await s.go('#cgv', 600);
    await s.go('#admin', 600);
    // Visiteur sur #admin : renvoyé vers la connexion, une seule page vue comptée pour cet écran.
    assert.deepEqual(hits.slice(-3), ['#offres', '#cgv', '#connexion']);
    assert.deepEqual(s.errors, []);
  } finally { await s.browser.close(); }
});

test('admin : onglet SEO & Trafic', async () => {
  const api = async (u) => {
    if (u.pathname === '/api/mon-offre') return { body: JSON.stringify({ offer: null }), contentType: 'application/json' };
    if (u.pathname === '/api/admin/membres') return { body: JSON.stringify({ total: 0, page: 1, pageSize: 50, members: [] }), contentType: 'application/json' };
    if (u.pathname === '/api/admin/trafic') return { body: JSON.stringify({ days: Number(u.searchParams.get('jours')), total: 4992, previous: 0, daily: [{ day: '2026-12-02', views: 1634 }, { day: '2026-12-03', views: 153 }], pages: [{ path: '/cv/vendeur/', views: 40 }], sources: [{ source: 'Google', views: 30 }] }), contentType: 'application/json' };
    return { status: 204, body: '' };
  };
  const s = await openSite({ session: { access_token: 't', user: { id: '11111111-1111-4111-8111-111111111111', email: 'admintech@xms-creat.fr', app_metadata: { role: 'admin' } } }, api });
  try {
    await s.go('#admin', 1000);
    await s.page.click('[data-tab="trafic"]');
    await wait(500);
    const text = await s.page.locator('#app').innerText();
    assert.match(text, /Pages vues/); assert.match(text, /4\s?992/); assert.match(text, /02\/12/); assert.match(text, /Google/);
    await s.page.click('[data-days="30"]');
    await wait(500);
    assert.match(await s.page.locator('#app').innerText(), /30 derniers jours/);
    assert.deepEqual(s.errors, []);
  } finally { await s.browser.close(); }
});

test('accueil stable au chargement : décalage de mise en page < 0,1', async () => {
  const s = await openSite({ session: false, viewport: { width: 390, height: 844 } });
  try {
    await s.go('', 1200);
    // buffered : relit tous les décalages survenus depuis le début du chargement.
    const cls = await s.page.evaluate(() => new Promise(done => { let t = 0; new PerformanceObserver(l => { for (const e of l.getEntries()) if (!e.hadRecentInput) t += e.value; }).observe({ type: 'layout-shift', buffered: true }); setTimeout(() => done(t), 300); }));
    assert.ok(cls < 0.1, 'CLS ' + cls);
  } finally { await s.browser.close(); }
});

test('un seul titre principal : connexion, inscription, candidatures', async () => {
  let s = await openSite({ session: false });
  try {
    for (const h of ['#connexion', '#inscription']) { await s.go(h, 500); assert.equal(await s.page.locator('h1').count(), 1, h); }
  } finally { await s.browser.close(); }
  s = await openSite();
  try { await s.go('#candidatures', 800); assert.equal(await s.page.locator('h1').count(), 1, '#candidatures'); } finally { await s.browser.close(); }
});

test('page publique, personne déjà connectée : « Mon espace » au lieu de « Se connecter »', async () => {
  const s = await openSite({ session: false });
  try {
    await s.go('cv/vendeur/', 300);
    assert.equal(await s.page.locator('header a[href="/#connexion"]').count(), 1);
    await s.page.evaluate(() => localStorage.setItem('sb-nuovivnmfngkghbwhoqr-auth-token', '{"access_token":"x"}'));
    await s.go('cv/vendeur/', 300);
    assert.equal(await s.page.locator('header a[href="/#connexion"]').count(), 0);
    assert.equal(await s.page.locator('header a[href="/#espace"]').count(), 1);
    assert.deepEqual(s.errors, []);
  } finally { await s.browser.close(); }
});

test('entreprises : Essentiel invité à passer à Plus ; Plus voit la recherche', async () => {
  for (const [offer, invite] of [[null, true], ['plus', false]]) {
    const api = async (u) => u.pathname === '/api/mon-offre' ? { body: JSON.stringify({ offer, ai: { used: 0, limit: 3 }, salesOpen: true }), contentType: 'application/json' } : { status: 204, body: '' };
    const s = await openSite({ api });
    try {
      await s.go('#entreprises', 900);
      assert.equal(await s.page.locator('#companySearchForm').count(), invite ? 0 : 1, String(offer));
      if (invite) { assert.match(await s.page.locator('#app').innerText(), /Plus et Pro/); assert.equal(await s.page.locator('#app a[href="#offres"]').count() > 0, true); }
      assert.equal(await s.page.locator('h1').count(), 1);
      assert.deepEqual(s.errors, []);
    } finally { await s.browser.close(); }
  }
});

test('admin : « Mon accès de test » s’affiche sans attendre la liste des membres, et ne clignote pas entre onglets', async () => {
  const offerCalls = [];
  const api = async (u) => {
    if (u.pathname === '/api/mon-offre') { offerCalls.push(1); return { body: JSON.stringify({ offer: 'plus' }), contentType: 'application/json' }; }
    if (u.pathname === '/api/admin/membres') { await wait(2000); return { body: JSON.stringify({ total: 0, page: 1, pageSize: 50, members: [] }), contentType: 'application/json' }; }
    if (u.pathname.startsWith('/api/admin/trafic')) return { body: JSON.stringify({ days: 7, total: 0, previous: 0, daily: [], pages: [], sources: [] }), contentType: 'application/json' };
    return { status: 404, body: '{}' };
  };
  const s = await openSite({ session: { access_token: 't', user: { id: '11111111-1111-4111-8111-111111111111', email: 'a@x.fr', app_metadata: { role: 'admin' } } }, api });
  try {
    await s.go('#admin', 700);
    // La liste des membres met 2 s ; le bloc d'accès doit déjà être là, avec la bonne offre.
    assert.equal(await s.page.locator('#admTest [data-test-plan]').count(), 3);
    assert.equal(await s.page.getAttribute('#admTest [data-test-plan="plus"]', 'aria-pressed'), 'true');
    await wait(1800);
    await s.page.click('[data-tab="trafic"]');
    // Changement d'onglet : bloc affiché immédiatement, sans nouveau chargement.
    assert.equal(await s.page.locator('#admTest [data-test-plan]').count(), 3);
    await wait(300);
    assert.equal(offerCalls.length, 1);
    assert.deepEqual(s.errors, []);
  } finally { await s.browser.close(); }
});

test('admin : la dernière offre de test connue s’affiche immédiatement, puis est vérifiée', async () => {
  const api = async (u) => {
    if (u.pathname === '/api/mon-offre') { await wait(1500); return { body: JSON.stringify({ offer: 'pro' }), contentType: 'application/json' }; }
    if (u.pathname === '/api/admin/membres') return { body: JSON.stringify({ total: 0, page: 1, pageSize: 50, members: [] }), contentType: 'application/json' };
    return { status: 404, body: '{}' };
  };
  const s = await openSite({ session: { access_token: 't', user: { id: '11111111-1111-4111-8111-111111111111', email: 'a@x.fr', app_metadata: { role: 'admin' } } }, api });
  try {
    await s.page.addInitScript(() => localStorage.setItem('xms-admin-test-offer', 'plus'));
    await s.go('#admin', 400);
    assert.equal(await s.page.getAttribute('#admTest [data-test-plan="plus"]', 'aria-pressed'), 'true');   // tout de suite
    await wait(1600);
    assert.equal(await s.page.getAttribute('#admTest [data-test-plan="pro"]', 'aria-pressed'), 'true');    // vérifié
    assert.equal(await s.page.evaluate(() => localStorage.getItem('xms-admin-test-offer')), 'pro');
    assert.deepEqual(s.errors, []);
  } finally { await s.browser.close(); }
});

test('PDF : les fonds de couleur des CV s’impriment même sans « Graphiques d’arrière-plan »', async () => {
  const s = await openSite({ session: false });
  try {
    await s.go('#accueil', 600);
    const v = await s.page.evaluate(() => { const d = document.createElement('div'); d.innerHTML = XMS_CV.cvHtml(XMS_EXAMPLES.resumeFromExample('intermediaire-admin'), XMS_DATA.TEMPLATES.find(x => x.id === 'int-A')); document.body.appendChild(d); const el = d.querySelector('.cv'); const cs = getComputedStyle(el); return cs.printColorAdjust || cs.webkitPrintColorAdjust; });
    assert.equal(v, 'exact');
  } finally { await s.browser.close(); }
});
