/* Pages « Entreprises qui recrutent » : une par secteur (famille de métiers), plus la page d'entrée. */
import { esc, pageTitle, cta, builders, faqHtml } from './lib.mjs';
import { families, linkList } from './cv.mjs';

const HOME = { name: 'Accueil', path: '/' };
const HUB = { name: 'Entreprises qui recrutent', path: '/entreprises-qui-recrutent/' };

// Texte commun à tous les secteurs, écrit une seule fois.
const SPONTANEE = `<h2>La candidature spontanée, simplement</h2>
<p>Beaucoup d’entreprises recrutent sans publier d’annonce. Elles gardent les bonnes candidatures et rappellent quand un poste se libère. Envoyer votre CV avant les autres, c’est souvent passer en premier.</p>
<ol>
<li>Repérez les entreprises qui embauchent régulièrement dans votre métier, près de chez vous.</li>
<li>Adaptez votre lettre à chaque entreprise : une phrase sur ce qu’elle fait et pourquoi elle vous intéresse.</li>
<li>Envoyez votre candidature, puis relancez une semaine plus tard par téléphone ou par mail.</li>
</ol>
<p>Avec les offres Plus et Pro, XMS.CREAT s’appuie sur les données de France Travail (La Bonne Boîte) pour vous montrer les entreprises qui ont le plus de chances de recruter dans votre métier, autour de votre ville. Vous pouvez écrire votre lettre pour l’une d’elles en un clic.</p>`;

function familyTexts(texts, f) {
  const t = texts.familles[f];
  if (!t || !t.label || !t.intro || !t.ouRecruter?.length || !t.conseils?.length || !t.faq?.length || t.faq.some((x) => !x.q || !x.a)) throw new Error(`Texte manquant pour le secteur ${f} (seo/familles.json)`);
  return t;
}

function secteurPage(f, data, texts) {
  const t = familyTexts(texts, f);
  const jobs = data.JOBS.filter((j) => j.family === f);
  const label = t.label.toLowerCase();
  const body = `<p class="seo-lead">${esc(t.intro)}</p>
${cta('Voir les entreprises près de chez moi', '/#entreprises')}
<h2>Où recrutent les entreprises du secteur</h2>
<ul>${t.ouRecruter.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
<h2>Nos conseils pour être recruté</h2>
<ol>${t.conseils.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>
${SPONTANEE}
<h2>Questions fréquentes</h2>
${faqHtml(t.faq)}
<h2>Les métiers du secteur</h2>
<ul class="seo-links">${jobs.map((j) => `<li><a href="/cv/${esc(j.id)}/">${esc(j.label)}<small>Exemple de CV</small></a></li><li><a href="/lettre-de-motivation/${esc(j.id)}/">${esc(j.label)}<small>Lettre de motivation</small></a></li>`).join('')}</ul>
<section class="seo-box"><h2>Trouvez les entreprises qui recrutent autour de vous</h2><p>Indiquez votre métier et votre ville : vous voyez les entreprises qui embauchent le plus, et vous pouvez leur écrire directement. Inclus dans les offres Plus et Pro, dès 2,90 € pour 30 jours.</p>${cta('Voir les entreprises', '/#entreprises')}</section>`;
  return {
    path: `/entreprises-qui-recrutent/${f}/`,
    title: pageTitle(`Entreprises qui recrutent : ${label}`),
    description: `${t.label} : où recrutent les entreprises, comment faire une candidature spontanée et trouver celles qui embauchent près de chez vous.`.slice(0, 155),
    h1: `Entreprises qui recrutent : ${label}`,
    crumbs: [HOME, HUB, { name: t.label, path: `/entreprises-qui-recrutent/${f}/` }],
    body,
    kind: 'page'
  };
}

function hub(data, texts) {
  return {
    path: '/entreprises-qui-recrutent/',
    title: pageTitle('Entreprises qui recrutent près de chez vous'),
    description: 'Trouvez les entreprises qui recrutent dans votre métier, près de chez vous, et envoyez une candidature spontanée qui sort du lot.',
    h1: 'Entreprises qui recrutent',
    crumbs: [HOME, HUB],
    body: `<p class="seo-lead">Une grande partie des embauches se fait sans annonce. Choisissez votre secteur pour savoir où chercher et comment vous présenter.</p>
${cta('Voir les entreprises près de chez moi', '/#entreprises')}
${linkList(families(data.JOBS).map((f) => ({ href: `/entreprises-qui-recrutent/${f}/`, label: familyTexts(texts, f).label })))}`,
    kind: 'page'
  };
}

export const entreprisesPages = (data, texts) => [hub(data, texts), ...families(data.JOBS).map((f) => secteurPage(f, data, texts))];

builders.push(entreprisesPages);
