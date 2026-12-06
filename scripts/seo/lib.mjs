/* Fabrication des pages publiques pour Google : données → pages → vérifications → HTML → fichiers. */
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import vm from 'node:vm';

export const GENERATED_DIRS = ['cv', 'lettre-de-motivation', 'entreprises-qui-recrutent', 'bilan-metier', 'guides'];
const TITLE_MAX = 60;
const DESCRIPTION_MAX = 155;
const SUFFIX = ' · XMS.CREAT';

/** Charge `content.js` comme le fait le navigateur, et renvoie ses données. */
export function loadSiteData(root) {
  return siteDataFromSource(readFileSync(join(root, 'assets/js/content.js'), 'utf8'));
}

/** Même chose à partir du texte de `content.js` (utilisé par l'admin, qui le lit sur GitHub). */
export function siteDataFromSource(src) {
  const ctx = vm.createContext({});
  ctx.window = ctx;
  vm.runInContext(src, ctx, { filename: 'content.js' });
  const { JOBS, LETTERS, STAGE_LETTERS, LEVELS } = ctx.XMS_DATA;
  return { JOBS, LETTERS, STAGE_LETTERS, LEVELS };
}

/** Lit les textes rédigés dans `seo/`. */
export function loadTexts(root) {
  const read = (f) => JSON.parse(readFileSync(join(root, 'seo', f), 'utf8'));
  return { metiers: read('metiers.json'), familles: read('familles.json'), guides: read('guides.json'), bilan: read('bilan.json') };
}

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const pageTitle = (main) => (main.length + SUFFIX.length <= TITLE_MAX ? main + SUFFIX : main);

export const cta = (label, href) => `<p class="seo-cta-row"><a class="btn primary seo-cta" href="${esc(href)}">${esc(label)} <span aria-hidden="true">→</span></a></p>`;

/** Questions fréquentes : liste de questions-réponses rédigées, ouvertes au clic. */
export const faqHtml = (faq) => `<div class="seo-faq">${faq.map((x) => `<details><summary>${esc(x.q)}</summary><p>${esc(x.a)}</p></details>`).join('')}</div>`;

/** Constructeurs de pages : chaque famille de pages s'ajoute ici. */
export const builders = [];

export const buildSite = (data, texts) => builders.flatMap((b) => b(data, texts));

/** Lève une erreur qui nomme la page fautive si le site ne peut pas partir en ligne. */
export function checkSite(pages) {
  const paths = new Set(), titles = new Map(), descriptions = new Map();
  for (const p of pages) {
    if (paths.has(p.path)) throw new Error(`Adresse en double : ${p.path}`);
    paths.add(p.path);
    if (titles.has(p.title)) throw new Error(`Titre en double sur ${p.path} et ${titles.get(p.title)}`);
    titles.set(p.title, p.path);
    if (descriptions.has(p.description)) throw new Error(`Description en double sur ${p.path} et ${descriptions.get(p.description)}`);
    descriptions.set(p.description, p.path);
    if (p.title.length > TITLE_MAX) throw new Error(`Titre trop long (${p.title.length}) sur ${p.path}`);
    if (p.description.length > DESCRIPTION_MAX) throw new Error(`Description trop longue (${p.description.length}) sur ${p.path}`);
    if (/<h1[\s>]/.test(p.body)) throw new Error(`Titre principal en trop dans le corps de ${p.path}`);
  }
  for (const p of pages) {
    for (const [, href] of p.body.matchAll(/href="([^"]*)"/g)) {
      if (!href.startsWith('/') || href === '/' || href.startsWith('/#') || href.startsWith('/assets/')) continue;
      if (!paths.has(href)) throw new Error(`Lien cassé ${href} sur ${p.path}`);
    }
  }
}

const header = () => `<header class="top"><a class="logo" href="/" aria-label="XMS.CREAT, accueil"><img src="/assets/img/xms-creat-logo.svg" alt="" width="164" height="32"></a><div class="top-actions"><a class="btn ghost" href="/#offres">Offres</a><a class="btn ghost" href="/#connexion">Se connecter</a><a class="btn primary" href="/#inscription">Créer un compte</a></div></header>`;

const footer = () => `<footer class="seo-footer"><nav aria-label="Pages utiles"><a href="/cv/">Exemples de CV</a><a href="/lettre-de-motivation/">Lettres de motivation</a><a href="/entreprises-qui-recrutent/">Entreprises qui recrutent</a><a href="/guides/">Conseils</a><a href="/bilan-metier/">Bilan métier</a><a href="/#offres">Offres</a><a href="/#mentions">Mentions légales</a><a href="/#confidentialite">Confidentialité</a><a href="/#cgv">CGV</a></nav><p>© XMS.CREAT</p></footer>`;

const crumbsHtml = (crumbs) => `<nav class="seo-crumbs" aria-label="Fil d’Ariane"><ol>${crumbs.map((c, i) => (i === crumbs.length - 1 ? `<li aria-current="page">${esc(c.name)}</li>` : `<li><a href="${esc(c.path)}">${esc(c.name)}</a></li>`)).join('')}</ol></nav>`;

// JSON-LD dans une balise <script> : on neutralise « < » pour qu'aucun texte ne puisse fermer la balise.
const jsonLd = (obj) => `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, '\\u003c')}</script>`;

/** Document HTML complet d'une page. */
export function renderPage(page, base) {
  const url = base + page.path;
  const ld = [jsonLd({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: page.crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: base + c.path })) })];
  if (page.kind === 'article') ld.push(jsonLd({ '@context': 'https://schema.org', '@type': 'Article', headline: page.h1, description: page.description, inLanguage: 'fr', mainEntityOfPage: url, publisher: { '@type': 'Organization', name: 'XMS.CREAT', logo: { '@type': 'ImageObject', url: base + '/assets/img/xms-creat-icone.png' } } }));
  return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(page.title)}</title>
<meta name="description" content="${esc(page.description)}">
<link rel="canonical" href="${esc(url)}">
<meta property="og:site_name" content="XMS.CREAT">
<meta property="og:title" content="${esc(page.title)}">
<meta property="og:description" content="${esc(page.description)}">
<meta property="og:url" content="${esc(url)}">
<meta property="og:type" content="${page.kind === 'article' ? 'article' : 'website'}">
<meta property="og:image" content="${esc(base)}/assets/img/xms-creat-icone.png">
<link rel="icon" href="/assets/img/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/assets/img/favicon-32.png" type="image/png" sizes="32x32">
<link rel="apple-touch-icon" href="/assets/img/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/css/app.css">
<link rel="stylesheet" href="/assets/css/seo.css">
<script src="/assets/js/stats.js" defer></script>
<script src="/assets/js/seo-nav.js" defer></script>
${ld.join('\n')}
</head>
<body class="seo">
${header()}
<main class="seo-main">
${crumbsHtml(page.crumbs)}
<article class="seo-article">
<h1>${esc(page.h1)}</h1>
${page.body}
</article>
</main>
${footer()}
</body>
</html>
`;
}

export function sitemapXml(pages, base, date) {
  const urls = ['/', ...pages.map((p) => p.path)].map((p) => `<url><loc>${esc(base + p)}</loc><lastmod>${date}</lastmod></url>`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;
}

export const robotsTxt = (base) => `User-agent: *\nAllow: /\nSitemap: ${base}/sitemap.xml\n`;

/** Efface les pages fabriquées la fois précédente, puis écrit les nouvelles. */
export function writeSite(root, pages, base, date) {
  for (const p of pages) {
    if (!GENERATED_DIRS.includes(p.path.split('/')[1]) || p.path.includes('..')) throw new Error(`Adresse hors des dossiers fabriqués : ${p.path}`);
  }
  for (const d of GENERATED_DIRS) rmSync(join(root, d), { recursive: true, force: true });
  for (const p of pages) {
    const dir = join(root, p.path);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'index.html'), renderPage(p, base));
  }
  writeFileSync(join(root, 'sitemap.xml'), sitemapXml(pages, base, date));
  writeFileSync(join(root, 'robots.txt'), robotsTxt(base));
}
