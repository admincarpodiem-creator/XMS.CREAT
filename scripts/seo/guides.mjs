/* Guides de recherche d'emploi, page d'entrée /guides/ et page /bilan-metier/. */
import { esc, pageTitle, cta, builders } from './lib.mjs';
import { families, familyLabel, linkList } from './cv.mjs';

const HOME = { name: 'Accueil', path: '/' };
const HUB = { name: 'Conseils', path: '/guides/' };

/** Rubriques de l'espace conseils, dans l'ordre d'affichage. Un guide sans rubrique connue va dans « Trouver un emploi ». */
export const RUBRIQUES = [
  { id: 'cv', title: 'Réussir son CV', intro: 'Les bonnes rubriques, la mise en page et les compétences qui donnent envie de vous rencontrer.', links: [{ href: '/cv/', label: 'Exemples de CV par métier', note: 'Un modèle rédigé pour chaque métier, à adapter.' }, { href: '/#espace-cv', label: 'Créer mon CV en ligne', note: '12 modèles gratuits, téléchargement en PDF.' }] },
  { id: 'lettre', title: 'Lettre de motivation', intro: 'Une méthode simple, des idées pour sortir du lot et la bonne présentation.', links: [{ href: '/lettre-de-motivation/', label: 'Exemples de lettres de motivation', note: 'Une lettre d’exemple par métier et par secteur.' }, { href: '/#espace-lettres', label: 'Écrire ma lettre en ligne', note: 'Guidée pas à pas, avec l’aide de l’IA.' }] },
  { id: 'candidature', title: 'Candidature et entretien', intro: 'Envoyer, relancer, préparer l’entretien : les étapes après le CV.', links: [{ href: '/entreprises-qui-recrutent/', label: 'Entreprises qui recrutent', note: 'Les secteurs qui embauchent et où postuler.' }] },
  { id: 'emploi', title: 'Trouver un emploi', intro: 'Premier emploi, reconversion, choix du métier : des repères pour avancer.', links: [{ href: '/bilan-metier/', label: 'Bilan métier gratuit', note: 'Cinq questions pour trouver des pistes de métiers.' }] }
];
const rubriqueOf = (g) => (RUBRIQUES.some((r) => r.id === g.category) ? g.category : 'emploi');

/** Échappe le texte puis transforme `[texte](/chemin/)` en lien interne. */
export const inlineLinks = (s) => esc(s).replace(/\[([^\]]+)\]\((\/[^)\s]*)\)/g, (m, label, href) => `<a href="${href}">${label}</a>`);

function guidePage(g, all = []) {
  for (const f of ['slug', 'title', 'description', 'intro', 'sections']) if (!g[f] || (Array.isArray(g[f]) && !g[f].length)) throw new Error(`Champ « ${f} » manquant dans un guide (seo/guides.json) : ${g.slug ?? '?'}`);
  const body = `<p class="seo-lead">${inlineLinks(g.intro)}</p>
${g.sections.map((s) => `<h2>${esc(s.h2)}</h2>\n${s.paragraphs.map((p) => `<p>${inlineLinks(p)}</p>`).join('\n')}`).join('\n')}
${(() => { const rel = all.filter((x) => x.slug !== g.slug && rubriqueOf(x) === rubriqueOf(g)).slice(0, 4); return rel.length ? `<h2>Dans la même rubrique</h2>\n${linkList(rel.map((x) => ({ href: `/guides/${x.slug}/`, label: x.title, note: x.description })))}` : ''; })()}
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
  const groups = RUBRIQUES.map((r) => {
    const list = guides.filter((g) => rubriqueOf(g) === r.id);
    return `<section class="seo-group seo-rubrique" id="${r.id}"><h2>${esc(r.title)}</h2><p>${esc(r.intro)}</p>
${linkList(list.map((g) => ({ href: `/guides/${g.slug}/`, label: g.title, note: g.description })))}
<p class="seo-tools">${r.links.map((l) => `<a href="${esc(l.href)}">${esc(l.label)}</a>`).join('<span aria-hidden="true"> · </span>')}</p></section>`;
  }).join('\n');
  return {
    path: '/guides/',
    title: pageTitle('Guides et conseils pour CV, lettre et emploi'),
    description: 'CV, lettre de motivation, candidature, entretien, premier emploi : nos guides et conseils simples et gratuits pour trouver un emploi.',
    h1: 'Guides et conseils',
    crumbs: [HOME, HUB],
    body: `<p class="seo-lead">Des conseils simples et concrets pour chaque étape de votre recherche : écrire votre CV, rédiger votre lettre, postuler, réussir l’entretien.</p>
<nav class="seo-chips" aria-label="Rubriques">${RUBRIQUES.map((r) => `<a href="#${r.id}">${esc(r.title)}</a>`).join('')}</nav>
${groups}
<section class="seo-box"><h2>Passez à l’action</h2><p>Créez votre CV et votre lettre en quelques minutes, gratuitement.</p>${cta('Créer mon CV gratuitement', '/#inscription')}</section>`,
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
    description: 'Cinq questions, deux minutes : notre bilan métier gratuit vous propose des pistes de métiers selon vos goûts. Gratuit avec votre compte.',
    h1: 'Quel métier pourrait vous correspondre ?',
    crumbs: [HOME, { name: 'Bilan métier', path: '/bilan-metier/' }],
    body: `<p class="seo-lead">${esc(b.intro)}</p>
${cta('Créer mon compte gratuit', '/#inscription')}
<h2>5 questions, environ 2 minutes</h2>
<p>Vous répondez spontanément à cinq questions sur ce que vous aimez faire. Le bilan fait ressortir les univers de métiers qui vous correspondent le mieux, avec des exemples de métiers à explorer. Le bilan est gratuit : il suffit de créer votre compte.</p>
<h2>Pour qui ?</h2>
<p>${esc(b.pourQui)}</p>
<h2>Ce que le bilan ne fait pas</h2>
<p>${esc(b.limites)}</p>
<h2>Des métiers à explorer, par secteur</h2>
${univers}
<section class="seo-box"><h2>Découvrez vos pistes</h2><p>Créez votre compte gratuit, faites le bilan, puis créez le CV adapté au métier qui vous attire.</p>${cta('Créer mon compte gratuit', '/#inscription')}</section>`,
    kind: 'page'
  };
}

export const guidesPages = (data, texts) => {
  const guides = texts.guides.map((g) => guidePage(g, texts.guides));
  return [guidesHub(texts.guides), ...guides, bilanPage(data, texts)];
};

builders.push(guidesPages);
