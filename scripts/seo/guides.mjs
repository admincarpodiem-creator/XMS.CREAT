/* Guides de recherche d'emploi, page d'entrée /guides/ et page /bilan-metier/. */
import { esc, pageTitle, cta, builders } from './lib.mjs';
import { families, familyLabel, linkList } from './cv.mjs';

const HOME = { name: 'Accueil', path: '/' };
const HUB = { name: 'Guides', path: '/guides/' };

/** Échappe le texte puis transforme `[texte](/chemin/)` en lien interne. */
export const inlineLinks = (s) => esc(s).replace(/\[([^\]]+)\]\((\/[^)\s]*)\)/g, (m, label, href) => `<a href="${href}">${label}</a>`);

function guidePage(g) {
  for (const f of ['slug', 'title', 'description', 'intro', 'sections']) if (!g[f] || (Array.isArray(g[f]) && !g[f].length)) throw new Error(`Champ « ${f} » manquant dans un guide (seo/guides.json) : ${g.slug ?? '?'}`);
  const body = `<p class="seo-lead">${inlineLinks(g.intro)}</p>
${g.sections.map((s) => `<h2>${esc(s.h2)}</h2>\n${s.paragraphs.map((p) => `<p>${inlineLinks(p)}</p>`).join('\n')}`).join('\n')}
<section class="seo-box"><h2>Passez à l’action</h2><p>Créez votre CV et votre lettre en quelques minutes, puis trouvez les entreprises qui recrutent près de chez vous.</p>${cta('Créer mon CV gratuitement', '/#inscription')}</section>`;
  return {
    path: `/guides/${g.slug}/`,
    title: pageTitle(g.title),
    description: g.description,
    h1: g.title,
    crumbs: [HOME, HUB, { name: g.title, path: `/guides/${g.slug}/` }],
    body,
    kind: 'article'
  };
}

function guidesHub(guides) {
  return {
    path: '/guides/',
    title: pageTitle('Guides de la recherche d’emploi'),
    description: 'Premier emploi, reconversion, candidature spontanée, entretien, relance : nos guides simples pour trouver un emploi.',
    h1: 'Guides de la recherche d’emploi',
    crumbs: [HOME, HUB],
    body: `<p class="seo-lead">Des conseils simples et concrets pour chaque étape de votre recherche, que vous cherchiez un premier emploi ou que vous changiez de métier.</p>
${linkList(guides.map((g) => ({ href: `/guides/${g.slug}/`, label: g.title, note: g.description })))}`,
    kind: 'page'
  };
}

function bilanPage(data, texts) {
  const b = texts.bilan;
  for (const f of ['intro', 'pourQui', 'limites']) if (!b?.[f]) throw new Error(`Texte « ${f} » manquant pour le bilan métier (seo/bilan.json)`);
  const univers = families(data.JOBS).map((f) => `<section class="seo-group"><h3>${esc(familyLabel(texts, f))}</h3>${linkList(data.JOBS.filter((j) => j.family === f).map((j) => ({ href: `/cv/${j.id}/`, label: j.label })))}</section>`).join('\n');
  return {
    path: '/bilan-metier/',
    title: pageTitle('Bilan métier gratuit : quel métier pour moi ?'),
    description: 'Cinq questions, deux minutes : notre bilan métier gratuit vous propose des pistes de métiers selon vos goûts. Sans inscription.',
    h1: 'Quel métier pourrait vous correspondre ?',
    crumbs: [HOME, { name: 'Bilan métier', path: '/bilan-metier/' }],
    body: `<p class="seo-lead">${esc(b.intro)}</p>
${cta('Faire mon bilan gratuitement', '/#bilan')}
<h2>5 questions, environ 2 minutes</h2>
<p>Vous répondez spontanément à cinq questions sur ce que vous aimez faire. Le bilan fait ressortir les univers de métiers qui vous correspondent le mieux, avec des exemples de métiers à explorer. Pas besoin de créer un compte.</p>
<h2>Pour qui ?</h2>
<p>${esc(b.pourQui)}</p>
<h2>Ce que le bilan ne fait pas</h2>
<p>${esc(b.limites)}</p>
<h2>Des métiers à explorer, par secteur</h2>
${univers}
<section class="seo-box"><h2>Découvrez vos pistes</h2><p>Faites le bilan, puis créez le CV adapté au métier qui vous attire.</p>${cta('Faire mon bilan', '/#bilan')}</section>`,
    kind: 'page'
  };
}

export const guidesPages = (data, texts) => {
  const guides = texts.guides.map(guidePage);
  return [guidesHub(texts.guides), ...guides, bilanPage(data, texts)];
};

builders.push(guidesPages);
