/* Pages « Lettre de motivation » : une par métier, plus la page d'entrée. */
import { esc, pageTitle, cta, builders, faqHtml } from './lib.mjs';

// Si le titre complet ne tient pas, on garde la forme courte (« équipier » au lieu de « équipier / équipière »).
const fitTitle = (full, short) => (pageTitle(full).length <= 60 ? pageTitle(full) : pageTitle(short));
import { metierName, metierTexts, familyLabel, families, linkList } from './cv.mjs';

const HOME = { name: 'Accueil', path: '/' };
const HUB = { name: 'Lettres de motivation', path: '/lettre-de-motivation/' };

/** Remplit le modèle « premier emploi » du site pour un métier. */
export function exampleLetter(job, data, texts) {
  const qualites = texts.familles[job.family]?.qualites;
  if (!qualites) throw new Error(`Texte « qualites » manquant pour le secteur ${job.family} (seo/familles.json)`);
  const values = {
    poste: job.label,
    entreprise: 'votre entreprise',
    experienceCle: 'mon stage dans ce domaine',
    qualites
  };
  return data.LETTERS.debutant[0].paragraphs.map((p) => p.replace(/\{(\w+)\}/g, (m, k) => {
    if (!(k in values)) throw new Error(`Emplacement {${k}} inconnu dans le modèle de lettre`);
    return values[k];
  }));
}

/** Remplit le modèle « Stage de formation » du site avec un exemple fictif. */
export function exampleStageLetter(data) {
  const values = {
    formation: 'première année de BTS Management commercial opérationnel', periode: ' de six semaines, du 6 janvier au 14 février 2027',
    entreprise: 'votre magasin', poste: 'vendeur ou vendeuse', experienceCle: 'ma formation', qualites: 'sens du contact, ponctualité et envie d’apprendre'
  };
  const t = (data.STAGE_LETTERS || []).find((x) => x.id === 's1');
  if (!t) throw new Error('Modèle de lettre de stage « s1 » manquant (content.js)');
  return t.paragraphs.map((p) => p.replace(/\{(\w+)\}/g, (m, k) => {
    if (!(k in values)) throw new Error(`Emplacement {${k}} inconnu dans le modèle de lettre de stage`);
    return values[k];
  }));
}

const STAGE_PATH = '/lettre-de-motivation/stage/';

function stagePage(data) {
  const body = `<p class="seo-lead">Pour décrocher un stage, la lettre compte autant que le CV : l’entreprise n’a aucune obligation de vous accueillir, elle doit donc comprendre en quelques lignes ce que vous cherchez, quand, et pourquoi chez elle.</p>
${cta('Écrire ma lettre de stage gratuitement', '/#inscription')}
<h2>Exemple de lettre de demande de stage</h2>
<div class="seo-letter">${exampleStageLetter(data).map((p) => `<p>${esc(p)}</p>`).join('')}</div>
<p>Sur XMS.CREAT, choisissez « Lettre de stage » : votre formation et votre expérience sont reprises de votre CV, et les dates du stage apparaissent dans l’objet.</p>
<h2>Les informations à ne pas oublier</h2>
<ul><li>Votre formation et votre établissement, en une phrase.</li><li>Les dates et la durée du stage, et s’il est obligatoire.</li><li>Le poste ou le service où vous aimeriez apprendre.</li><li>La raison de votre choix : un produit, un savoir-faire, une équipe que vous connaissez.</li><li>La convention de stage signée avec votre école, qui rassure l’entreprise.</li></ul>
<h2>Stage de découverte ou reconversion</h2>
<p>Vous changez de métier ? Présentez ce qui vous attire dans ce nouveau métier et ce que votre parcours vous apporte déjà. Si vous êtes inscrit à France Travail, vous pouvez aussi proposer une période de mise en situation en milieu professionnel (PMSMP), qui permet de découvrir un métier quelques jours ou quelques semaines.</p>
<h2>Les erreurs fréquentes</h2>
<ul><li>Envoyer la même lettre à toutes les entreprises sans changer une ligne.</li><li>Oublier les dates : l’entreprise ne peut pas répondre sans elles.</li><li>Parler uniquement de ce que le stage vous apporte, sans dire ce que vous pouvez faire pour l’équipe.</li></ul>
<section class="seo-box"><h2>Votre lettre de stage, prête en quelques minutes</h2><p>Deux modèles : stage de formation et découverte du métier. Vous les modifiez librement, puis vous les téléchargez en PDF.</p>${cta('Écrire ma lettre de stage', '/#inscription')}</section>
<h2>Pour aller plus loin</h2>
${linkList([
  { href: '/lettre-de-motivation/', label: 'Exemples de lettre de motivation par métier' },
  { href: '/cv/', label: 'Exemples de CV par métier' },
  { href: '/guides/candidature-spontanee/', label: 'Réussir une candidature spontanée' }
])}`;
  return {
    path: STAGE_PATH,
    title: pageTitle('Lettre de motivation pour un stage'),
    description: 'Exemple de lettre de demande de stage, informations à indiquer et erreurs à éviter. Écrivez la vôtre gratuitement avec XMS.CREAT.',
    h1: 'Lettre de motivation pour un stage',
    crumbs: [HOME, HUB, { name: 'Lettre de stage', path: STAGE_PATH }],
    body,
    kind: 'page'
  };
}

/**
 * Forme masculine seule : « préparateur / préparatrice de commandes » → « préparateur de commandes ».
 * Ne touche pas « manœuvre / ouvrier polyvalent », où les deux mots sont des métiers différents.
 */
export function shortName(name) {
  const [left, right] = name.split(' / ');
  if (!right) return name;
  const lw = left.split(' '), rw = right.split(' ');
  if (lw[0].slice(0, 4) !== rw[0].slice(0, 4)) return name;
  return [...lw, ...rw.slice(lw.length)].join(' ');
}

function lettrePage(job, data, texts) {
  const t = metierTexts(texts, job.id, ['lettreIntro', 'lettreRecruteur', 'lettreExperimente', 'lettreExemple', 'lettrePhrases', 'lettreFaq']);
  if (t.lettreFaq.some((x) => !x.q || !x.a)) throw new Error(`Question ou réponse vide dans « lettreFaq » pour le métier ${job.id} (seo/metiers.json)`);
  const name = metierName(job);
  const neighbours = data.JOBS.filter((j) => j.family === job.family && j.id !== job.id);
  const body = `<p class="seo-lead">${esc(t.lettreIntro)}</p>
${cta('Écrire ma lettre gratuitement', '/#inscription')}
<h2>Exemple 1 : lettre de motivation ${esc(name)} pour un premier emploi</h2>
<div class="seo-letter">${exampleLetter(job, data, texts).map((p) => `<p>${esc(p)}</p>`).join('')}</div>
<p>Sur XMS.CREAT, la lettre se remplit à partir de votre CV, du poste et de l’entreprise visés. Vous l’adaptez ensuite en quelques clics.</p>
<h2>Ce que le recruteur veut lire</h2>
<p>${esc(t.lettreRecruteur)}</p>
<h2>Exemple 2 : lettre de motivation ${esc(name)} avec de l’expérience</h2>
<p>${esc(t.lettreExperimente)}</p>
<div class="seo-letter">${t.lettreExemple.map((p) => `<p>${esc(p)}</p>`).join('')}</div>
<p>Exemple fictif : remplacez les noms, les lieux et les chiffres par les vôtres.</p>
<h2>Des phrases à reprendre dans votre lettre</h2>
<ul>${t.lettrePhrases.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
<h2>Questions fréquentes</h2>
${faqHtml(t.lettreFaq)}
<section class="seo-box"><h2>Votre lettre, prête en quelques minutes</h2><p>Indiquez le poste et l’entreprise : la lettre se construit à partir de votre profil. Vous la modifiez librement, puis vous la téléchargez en PDF.</p>${cta('Écrire ma lettre', '/#inscription')}</section>
<h2>Pour aller plus loin</h2>
${linkList([
  { href: `/cv/${job.id}/`, label: `Exemple de CV ${name}` },
  { href: `/entreprises-qui-recrutent/${job.family}/`, label: `Entreprises qui recrutent : ${familyLabel(texts, job.family).toLowerCase()}` },
  { href: '/guides/candidature-spontanee/', label: 'Réussir une candidature spontanée' },
  { href: '/guides/mise-en-page-lettre-de-motivation/', label: 'Bien présenter sa lettre de motivation' },
  ...neighbours.map((j) => ({ href: `/lettre-de-motivation/${j.id}/`, label: `Lettre de motivation ${metierName(j)}` }))
])}`;
  const short = shortName(name);
  const rich = pageTitle(`Lettre de motivation ${name} : 2 exemples`);
  const richShort = pageTitle(`Lettre de motivation ${short} : 2 exemples`);
  const title = rich.length <= 60 ? rich : richShort.length <= 60 ? richShort : fitTitle(`Lettre de motivation ${name}`, `Lettre de motivation ${short}`);
  const longDesc = `2 exemples de lettre de motivation ${name} (premier emploi et avec expérience), phrases à reprendre et réponses à vos questions.`;
  return {
    path: `/lettre-de-motivation/${job.id}/`,
    title,
    description: longDesc.length <= 155 ? longDesc : `2 exemples de lettre de motivation ${short}, débutant ou expérimenté, et nos conseils. Écrivez la vôtre gratuitement.`,
    h1: `Lettre de motivation ${job.label}`,
    crumbs: [HOME, HUB, { name: job.label, path: `/lettre-de-motivation/${job.id}/` }],
    body,
    kind: 'page'
  };
}

function lettreHub(data, texts) {
  const groups = families(data.JOBS).map((f) => `<section class="seo-group"><h2>${esc(familyLabel(texts, f))}</h2>${linkList(data.JOBS.filter((j) => j.family === f).map((j) => ({ href: `/lettre-de-motivation/${j.id}/`, label: j.label })))}</section>`).join('\n');
  return {
    path: '/lettre-de-motivation/',
    title: pageTitle('Exemples de lettre de motivation'),
    description: `${data.JOBS.length} exemples de lettre de motivation par métier, pour un premier emploi ou avec de l’expérience. Écrivez la vôtre gratuitement.`,
    h1: 'Exemples de lettre de motivation par métier',
    crumbs: [HOME, HUB],
    body: `<p class="seo-lead">Une bonne lettre de motivation est courte, précise et écrite pour une entreprise en particulier. Choisissez votre métier pour voir un exemple et savoir ce que le recruteur attend.</p>
${cta('Écrire ma lettre gratuitement', '/#inscription')}
<p>Vous cherchez un stage ? Voir notre <a href="${STAGE_PATH}">exemple de lettre de motivation pour un stage</a>.</p>
${groups}`,
    kind: 'page'
  };
}

export const lettrePages = (data, texts) => {
  if (data.JOBS.some((j) => j.id === 'stage')) throw new Error('Un métier ne peut pas s’appeler « stage » : adresse réservée à la lettre de stage');
  return [lettreHub(data, texts), stagePage(data), ...data.JOBS.map((j) => lettrePage(j, data, texts))];
};

builders.push(lettrePages);
