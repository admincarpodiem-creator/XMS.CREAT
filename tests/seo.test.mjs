import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { esc, pageTitle, renderPage, checkSite, sitemapXml, robotsTxt, writeSite } from '../scripts/seo/lib.mjs';

const BASE = 'https://xms-creat.fr';
const page = (o = {}) => ({ path: '/cv/', title: 'Exemples de CV · XMS.CREAT', description: 'Des exemples de CV par métier.', h1: 'Exemples de CV', crumbs: [{ name: 'Accueil', path: '/' }, { name: 'CV', path: '/cv/' }], body: '<p>Bonjour</p>', kind: 'page', ...o });
const count = (s, re) => (s.match(re) || []).length;

test('renderPage : canonical, titre, un seul h1, JSON-LD', () => {
  const html = renderPage(page(), BASE);
  assert.ok(html.includes('<link rel="canonical" href="https://xms-creat.fr/cv/">'));
  assert.ok(html.includes('<title>Exemples de CV · XMS.CREAT</title>'));
  assert.equal(count(html, /<h1[\s>]/g), 1);
  assert.ok(html.includes('"@type":"BreadcrumbList"'));
  assert.ok(!html.includes('"@type":"Article"'));
  assert.ok(renderPage(page({ kind: 'article' }), BASE).includes('"@type":"Article"'));
});

test('pages SEO : script de mesure anonyme chargé', () => {
  assert.ok(renderPage(page(), BASE).includes('<script src="/assets/js/stats.js" defer></script>'));
});

test('esc : le texte n’est jamais du HTML', () => {
  assert.equal(esc('Hygiène <HACCP> & "sécurité"'), 'Hygiène &lt;HACCP&gt; &amp; &quot;sécurité&quot;');
  const html = renderPage(page({ h1: 'Hygiène <HACCP> & "sécurité"' }), BASE);
  assert.ok(html.includes('Hygiène &lt;HACCP&gt; &amp; &quot;sécurité&quot;'));
  assert.ok(!html.includes('<HACCP>'));
});

test('pageTitle retire le suffixe si trop long', () => {
  assert.equal(pageTitle('x'.repeat(55)), 'x'.repeat(55));
  assert.equal(pageTitle('Exemple'), 'Exemple · XMS.CREAT');
});

test('checkSite : doublon, longueur, h1 dans le corps, lien cassé', () => {
  const b = page({ path: '/guides/', title: 'Guides · XMS.CREAT', description: 'Autre description.' });
  assert.doesNotThrow(() => checkSite([page(), b]));
  assert.throws(() => checkSite([page(), page({ title: 'Autre' })]), /\/cv\//);
  assert.throws(() => checkSite([page({ title: 'x'.repeat(61) })]), /\/cv\//);
  assert.throws(() => checkSite([page({ description: 'x'.repeat(156) })]), /\/cv\//);
  assert.throws(() => checkSite([page({ body: '<h1>Deux</h1>' })]), /\/cv\//);
  assert.throws(() => checkSite([page({ body: '<a href="/cv/inexistant/">x</a>' })]), /\/cv\/inexistant\//);
  assert.doesNotThrow(() => checkSite([page({ body: '<a href="/">a</a><a href="/#bilan">b</a><a href="/assets/img/x.svg">c</a>' })]));
});

test('sitemap et robots', () => {
  const xml = sitemapXml([page(), page({ path: '/guides/' })], BASE, '2026-12-03');
  assert.ok(xml.includes('<loc>https://xms-creat.fr/</loc>'));
  assert.ok(xml.includes('<loc>https://xms-creat.fr/cv/</loc>'));
  assert.ok(xml.includes('<loc>https://xms-creat.fr/guides/</loc>'));
  assert.equal(count(xml, /<loc>/g), 3);
  assert.ok(xml.includes('<lastmod>2026-12-03</lastmod>'));
  assert.equal(robotsTxt(BASE), 'User-agent: *\nAllow: /\nSitemap: https://xms-creat.fr/sitemap.xml\n');
});

test('writeSite efface les anciennes pages', () => {
  const root = mkdtempSync(join(tmpdir(), 'seo-'));
  mkdirSync(join(root, 'cv/ancien'), { recursive: true });
  writeFileSync(join(root, 'cv/ancien/index.html'), 'vieux');
  writeSite(root, [page(), page({ path: '/cv/vendeur/' })], BASE, '2026-12-03');
  assert.ok(!existsSync(join(root, 'cv/ancien')));
  assert.ok(existsSync(join(root, 'cv/index.html')));
  assert.ok(existsSync(join(root, 'cv/vendeur/index.html')));
  assert.ok(existsSync(join(root, 'sitemap.xml')));
  assert.ok(existsSync(join(root, 'robots.txt')));
});

test('writeSite refuse d’écrire hors des dossiers fabriqués', () => {
  const root = mkdtempSync(join(tmpdir(), 'seo-'));
  assert.throws(() => writeSite(root, [page({ path: '/assets/' })], BASE, '2026-12-03'), /\/assets\//);
});

test('checkSite : description en double', () => {
  assert.throws(() => checkSite([page(), page({ path: '/guides/', title: 'Guides' })]), /description/i);
});

/* ---------- Pages réelles ---------- */
import { loadSiteData, loadTexts } from '../scripts/seo/lib.mjs';
import { cvPages, metierName } from '../scripts/seo/cv.mjs';

const ROOT = new URL('../', import.meta.url).pathname;
const DATA = loadSiteData(ROOT);
const TEXTS = loadTexts(ROOT);
const byPath = (pages, p) => pages.find((x) => x.path === p);
const without = (key, id) => ({ ...TEXTS, [key]: Object.fromEntries(Object.entries(TEXTS[key]).filter(([k]) => k !== id)) });

test('une page CV par métier, plus la page d’entrée', () => {
  const pages = cvPages(DATA, TEXTS);
  assert.equal(pages.length, DATA.JOBS.length + 1);
  assert.ok(byPath(pages, '/cv/vendeur/'));
  assert.ok(byPath(pages, '/cv/'));
});

test('page CV : contenu tiré du métier', () => {
  const p = byPath(cvPages(DATA, TEXTS), '/cv/vendeur/');
  const job = DATA.JOBS.find((j) => j.id === 'vendeur');
  for (const s of job.skills) assert.ok(p.body.includes(esc(s)), s);
  for (const t of TEXTS.metiers.vendeur.cvTips) assert.ok(p.body.includes(esc(t)), t);
  assert.ok(p.body.includes('href="/#inscription"'));
});

test('page CV : liens vers la lettre et les métiers voisins', () => {
  const p = byPath(cvPages(DATA, TEXTS), '/cv/vendeur/');
  assert.ok(p.body.includes('href="/lettre-de-motivation/vendeur/"'));
  assert.ok(p.body.includes('href="/cv/caissier/"'));
});

test('texte manquant : erreur qui nomme le métier', () => {
  assert.throws(() => cvPages(DATA, without('metiers', 'plombier')), /plombier/);
});

test('titres CV dans la limite', () => {
  const pages = cvPages(DATA, TEXTS);
  for (const p of pages) assert.ok(p.title.length <= 60 && p.description.length <= 155, p.path);
  assert.equal(new Set(pages.map((p) => p.title)).size, pages.length);
  assert.equal(new Set(pages.map((p) => p.description)).size, pages.length);
  assert.equal(metierName(DATA.JOBS.find((j) => j.id === 'ash')), 'agent de service hospitalier (ASH)');
  assert.equal(byPath(pages, '/cv/assistant-administratif/').h1, 'Exemple de CV Assistant(e) administratif(ve)');
});

import { lettrePages } from '../scripts/seo/lettre.mjs';

test('une page lettre par métier, plus la page d’entrée et la lettre de stage', () => {
  const pages = lettrePages(DATA, TEXTS);
  assert.equal(pages.length, DATA.JOBS.length + 2);
  const stage = byPath(pages, '/lettre-de-motivation/stage/');
  assert.ok(stage); assert.ok(!stage.body.includes('{')); assert.match(stage.body, /demande de stage|un stage de six semaines/);
  assert.ok(byPath(pages, '/lettre-de-motivation/').body.includes('href="/lettre-de-motivation/stage/"'));
  assert.ok(byPath(pages, '/lettre-de-motivation/'));
  assert.ok(byPath(pages, '/lettre-de-motivation/serveur/'));
});

test('lettre d’exemple remplie, sans accolade restante', () => {
  const p = byPath(lettrePages(DATA, TEXTS), '/lettre-de-motivation/serveur/');
  assert.ok(p.body.includes('Serveur'));
  assert.ok(!p.body.includes('{'));
  assert.ok(p.body.includes('href="/cv/serveur/"'));
  assert.ok(p.body.includes(esc(TEXTS.metiers.serveur.lettreRecruteur)));
});

test('texte lettre manquant : erreur qui nomme le métier', () => {
  const t = structuredClone(TEXTS);
  delete t.metiers.cariste.lettreIntro;
  assert.throws(() => lettrePages(DATA, t), /cariste/);
});

test('titres lettre dans la limite et uniques', () => {
  const pages = [...cvPages(DATA, TEXTS), ...lettrePages(DATA, TEXTS)];
  for (const p of pages) assert.ok(p.title.length <= 60 && p.description.length <= 155, p.path);
  assert.equal(new Set(pages.map((p) => p.title)).size, pages.length);
});

test('titre trop long : forme masculine seule, sans suffixe', () => {
  const p = byPath(lettrePages(DATA, TEXTS), '/lettre-de-motivation/employe-restauration-rapide/');
  assert.equal(p.title, 'Lettre de motivation équipier en restauration rapide');
});

import { entreprisesPages } from '../scripts/seo/entreprises.mjs';

test('une page par famille de métiers', () => {
  const fams = [...new Set(DATA.JOBS.map((j) => j.family))];
  const pages = entreprisesPages(DATA, TEXTS);
  assert.equal(pages.length, fams.length + 1);
  for (const f of fams) assert.ok(byPath(pages, `/entreprises-qui-recrutent/${f}/`), f);
});

test('page secteur : métiers et outil', () => {
  const p = byPath(entreprisesPages(DATA, TEXTS), '/entreprises-qui-recrutent/btp/');
  assert.ok(p.body.includes('href="/cv/macon/"'));
  assert.ok(p.body.includes('href="/lettre-de-motivation/macon/"'));
  assert.ok(p.body.includes('href="/#entreprises"'));
});

test('famille sans texte : erreur', () => {
  assert.throws(() => entreprisesPages(DATA, without('familles', 'logistique')), /logistique/);
});

test('page d’entrée CV : libellés de secteur', () => {
  assert.ok(byPath(cvPages(DATA, TEXTS), '/cv/').body.includes(esc(TEXTS.familles.btp.label)));
});

import { guidesPages, inlineLinks } from '../scripts/seo/guides.mjs';

test('16 guides, page d’entrée et bilan', () => {
  const pages = guidesPages(DATA, TEXTS);
  assert.equal(pages.length, 18);
  const guides = pages.filter((p) => p.path.startsWith('/guides/') && p.path !== '/guides/');
  assert.equal(guides.length, 16);
  for (const g of guides) {
    assert.equal(g.kind, 'article');
    assert.ok(renderPage(g, BASE).includes('"@type":"Article"'), g.path);
  }
  assert.ok(byPath(pages, '/guides/candidature-spontanee/'));
});

test('lien de guide converti et vérifié', () => {
  assert.equal(inlineLinks('Voir [voir l’exemple](/cv/vendeur/) & <b>'), 'Voir <a href="/cv/vendeur/">voir l’exemple</a> &amp; &lt;b&gt;');
  assert.throws(() => checkSite([page({ body: inlineLinks('[x](/cv/inexistant/)') })]), /\/cv\/inexistant\//);
});

test('bilan : univers et métiers, bouton vers la création de compte', () => {
  const p = byPath(guidesPages(DATA, TEXTS), '/bilan-metier/');
  for (const f of Object.values(TEXTS.familles)) assert.ok(p.body.includes(esc(f.label)), f.label);
  assert.ok(p.body.includes('href="/#inscription"'));
  assert.ok(!p.body.includes('href="/#bilan"'));
});

test('site complet : 93 pages valides', () => {
  const pages = [...cvPages(DATA, TEXTS), ...lettrePages(DATA, TEXTS), ...entreprisesPages(DATA, TEXTS), ...guidesPages(DATA, TEXTS)];
  assert.equal(pages.length, 93);
  assert.doesNotThrow(() => checkSite(pages));
});

test('lettre d’exemple : qualités du secteur, pas une liste de compétences', () => {
  const p = byPath(lettrePages(DATA, TEXTS), '/lettre-de-motivation/serveur/');
  assert.ok(TEXTS.familles.restauration.qualites?.length > 10);
  assert.ok(p.body.includes(esc(TEXTS.familles.restauration.qualites)));
  assert.ok(!/ et [a-zé]+ et /.test(p.body.match(/<div class="seo-letter">[\s\S]*?<\/div>/)[0]));
});

test('secteur sans qualités : erreur', () => {
  const t = structuredClone(TEXTS); delete t.familles.vente.qualites;
  assert.throws(() => lettrePages(DATA, t), /vente/);
});

test('aperçu de CV : intitulé accordé à la personne de l’exemple', () => {
  const p = byPath(cvPages(DATA, TEXTS), '/cv/vendeur/');
  assert.ok(p.body.includes(`${esc(TEXTS.metiers.vendeur.exemple.poste)} · ${esc(TEXTS.metiers.vendeur.exemple.ville)}`));
  assert.ok(!p.body.includes('Vendeur / Vendeuse · '));
  const t = structuredClone(TEXTS); delete t.metiers.cariste.exemple.poste;
  assert.throws(() => cvPages(DATA, t), /cariste/);
});

test('pages entreprises : réservé aux offres Plus et Pro, dit clairement', () => {
  const p = byPath(entreprisesPages(DATA, TEXTS), '/entreprises-qui-recrutent/btp/');
  assert.match(p.body, /offres Plus et Pro/);
});

test('espace conseils : 4 rubriques, chaque guide rangé, liens « même rubrique »', () => {
  const pages = guidesPages(DATA, TEXTS);
  const hub = byPath(pages, '/guides/');
  for (const id of ['cv', 'lettre', 'candidature', 'emploi']) assert.match(hub.body, new RegExp(`id="${id}"`));
  for (const g of TEXTS.guides) assert.ok(['cv', 'lettre', 'candidature', 'emploi'].includes(g.category), g.slug);
  for (const g of TEXTS.guides) assert.ok(hub.body.includes(`/guides/${g.slug}/`), g.slug);
  const cv = byPath(pages, '/guides/comment-faire-un-cv/');
  assert.match(cv.body, /Dans la même rubrique/); assert.match(cv.body, /\/guides\/mise-en-page-cv\//);
});

import { shortName } from '../scripts/seo/lettre.mjs';

test('page lettre : deuxième exemple, phrases et questions propres au métier', () => {
  const p = byPath(lettrePages(DATA, TEXTS), '/lettre-de-motivation/auxiliaire-vie/');
  const t = TEXTS.metiers['auxiliaire-vie'];
  for (const para of t.lettreExemple) assert.ok(p.body.includes(esc(para)), para);
  for (const x of t.lettrePhrases) assert.ok(p.body.includes(esc(x)), x);
  for (const x of t.lettreFaq) { assert.ok(p.body.includes(esc(x.q))); assert.ok(p.body.includes(esc(x.a))); }
  assert.ok(p.body.includes('class="seo-faq"'));
  assert.equal(p.title, 'Lettre de motivation auxiliaire de vie : 2 exemples');
});

test('chaque métier a son exemple de lettre, ses phrases et ses questions, sans doublon (hors formule de politesse)', () => {
  const seen = new Set();
  for (const j of DATA.JOBS) {
    const t = TEXTS.metiers[j.id];
    assert.ok(t.lettreExemple.length >= 3, j.id);
    assert.ok(t.lettrePhrases.length >= 3, j.id);
    assert.ok(t.lettreFaq.length >= 2 && t.cvFaq.length >= 2, j.id);
    for (const x of [...t.lettreExemple.slice(0, -1), ...t.lettrePhrases, ...t.lettreFaq.map((f) => f.q), ...t.cvFaq.map((f) => f.q)]) {
      assert.ok(!seen.has(x), `Texte en double (${j.id}) : ${x}`);
      seen.add(x);
    }
  }
});

test('lettre : question sans réponse ou champ manquant → erreur qui nomme le métier', () => {
  const t = structuredClone(TEXTS);
  t.metiers.cariste.lettreFaq[0].a = '';
  assert.throws(() => lettrePages(DATA, t), /cariste/);
  const u = structuredClone(TEXTS);
  delete u.metiers.plombier.lettreExemple;
  assert.throws(() => lettrePages(DATA, u), /plombier/);
});

test('forme courte du métier : seulement pour masculin / féminin', () => {
  assert.equal(shortName('vendeur / vendeuse'), 'vendeur');
  assert.equal(shortName('préparateur / préparatrice de commandes'), 'préparateur de commandes');
  assert.equal(shortName('chauffeur livreur / chauffeuse livreuse'), 'chauffeur livreur');
  assert.equal(shortName('manœuvre / ouvrier polyvalent'), 'manœuvre / ouvrier polyvalent');
  assert.match(byPath(lettrePages(DATA, TEXTS), '/lettre-de-motivation/manoeuvre/').title, /ouvrier polyvalent/);
});

test('page CV : questions fréquentes du métier', () => {
  const p = byPath(cvPages(DATA, TEXTS), '/cv/cariste/');
  for (const x of TEXTS.metiers.cariste.cvFaq) assert.ok(p.body.includes(esc(x.q)));
  const t = structuredClone(TEXTS);
  delete t.metiers.cariste.cvFaq;
  assert.throws(() => cvPages(DATA, t), /cariste/);
});

test('page secteur : conseils et questions propres au secteur', () => {
  const p = byPath(entreprisesPages(DATA, TEXTS), '/entreprises-qui-recrutent/logistique/');
  for (const x of TEXTS.familles.logistique.conseils) assert.ok(p.body.includes(esc(x)));
  for (const x of TEXTS.familles.logistique.faq) assert.ok(p.body.includes(esc(x.q)));
  const t = structuredClone(TEXTS);
  delete t.familles.sante.conseils;
  assert.throws(() => entreprisesPages(DATA, t), /sante/);
});
