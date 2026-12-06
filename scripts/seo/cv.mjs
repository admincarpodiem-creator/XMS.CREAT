/* Pages « Exemple de CV » : une par métier, plus la page d'entrée /cv/. */
import { esc, pageTitle, cta, builders, faqHtml } from './lib.mjs';

const HOME = { name: 'Accueil', path: '/' };
const HUB = { name: 'Exemples de CV', path: '/cv/' };

/** Libellé du métier pour une phrase : minuscule en tête de mot, sauf les sigles (« ASH »). */
export const metierName = (job) => job.label.split(' ').map((w) => (/^[A-ZÀ-Ý]{2,}\)?$|^\([A-Z]{2,}\)$/.test(w) ? w : w.charAt(0).toLowerCase() + w.slice(1))).join(' ');

/** Textes rédigés d'un métier : erreur explicite s'ils manquent. */
export function metierTexts(texts, id, fields) {
  const t = texts.metiers[id];
  for (const f of fields) if (!t || !t[f] || (Array.isArray(t[f]) && !t[f].length)) throw new Error(`Texte « ${f} » manquant pour le métier ${id} (seo/metiers.json)`);
  return t;
}

export const familyLabel = (texts, family) => texts.familles[family]?.label ?? family;

export const families = (jobs) => [...new Set(jobs.map((j) => j.family))];

export const linkList = (items) => `<ul class="seo-links">${items.map((i) => `<li><a href="${esc(i.href)}">${esc(i.label)}${i.note ? `<small>${esc(i.note)}</small>` : ''}</a></li>`).join('')}</ul>`;

const list = (xs) => `<ul>${xs.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;

function cvPreview(job, t) {
  const ex = t.exemple;
  return `<figure class="seo-cv" aria-label="Exemple de CV ${esc(job.label)}">
<p class="seo-cv-name">${esc(ex.prenom)}</p>
<p class="seo-cv-role">${esc(ex.poste)} · ${esc(ex.ville)}</p>
<h3>Profil</h3><p>${esc(t.cvResume)}</p>
<h3>Expérience</h3><ul>${job.missions.slice(0, 3).map((m) => `<li>${esc(m)}</li>`).join('')}${job.achievementsExamples?.[0] ? `<li><strong>${esc(job.achievementsExamples[0])}</strong></li>` : ''}</ul>
<h3>Compétences</h3><ul class="seo-cv-tags">${job.skills.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>
</figure>`;
}

function cvPage(job, data, texts) {
  const t = metierTexts(texts, job.id, ['cvIntro', 'cvResume', 'cvTips', 'exemple', 'cvFaq']);
  if (t.cvFaq.some((x) => !x.q || !x.a)) throw new Error(`Question ou réponse vide dans « cvFaq » pour le métier ${job.id} (seo/metiers.json)`);
  if (!t.exemple.prenom || !t.exemple.ville || !t.exemple.poste) throw new Error(`Exemple incomplet (prénom, ville, intitulé du poste) pour le métier ${job.id} (seo/metiers.json)`);
  const name = metierName(job);
  const neighbours = data.JOBS.filter((j) => j.family === job.family && j.id !== job.id);
  const body = `<p class="seo-lead">${esc(t.cvIntro)}</p>
${cta('Créer mon CV gratuitement', '/#inscription')}
<h2>Un exemple de CV ${esc(name)}</h2>
${cvPreview(job, t)}
<p>Exemple fictif. Sur XMS.CREAT, vous remplissez vos informations étape par étape et le CV se met en page tout seul.</p>
<h2>Les compétences à mettre en avant</h2>
${list(job.skills)}
<h2>Les missions à décrire</h2>
<p>Commencez chaque ligne par un verbe d’action, comme dans ces exemples :</p>
${list(job.missions)}
${job.achievementsExamples?.length ? `<h2>Des exemples de réalisations</h2><p>Un chiffre rend une expérience concrète. Par exemple :</p>${list(job.achievementsExamples)}` : ''}
<h2>Nos 3 conseils pour un CV ${esc(name)}</h2>
<ol>${t.cvTips.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>
<h2>Questions fréquentes</h2>
${faqHtml(t.cvFaq)}
<section class="seo-box"><h2>Faites votre CV en quelques minutes</h2><p>Répondez à des questions simples, choisissez un modèle et téléchargez votre CV en PDF. C’est gratuit.</p>${cta('Créer mon CV', '/#inscription')}</section>
<h2>Pour aller plus loin</h2>
${linkList([
  { href: `/lettre-de-motivation/${job.id}/`, label: `Lettre de motivation ${name}` },
  { href: `/entreprises-qui-recrutent/${job.family}/`, label: `Entreprises qui recrutent : ${familyLabel(texts, job.family).toLowerCase()}` },
  { href: '/guides/comment-faire-un-cv/', label: 'Comment faire un CV, étape par étape' },
  { href: '/guides/erreurs-cv/', label: 'Les erreurs à éviter sur un CV' },
  ...neighbours.map((j) => ({ href: `/cv/${j.id}/`, label: `Exemple de CV ${metierName(j)}` }))
])}`;
  return {
    path: `/cv/${job.id}/`,
    title: pageTitle(`Exemple de CV ${name}`),
    description: `Exemple de CV ${name} : compétences, missions et conseils pour décrocher un entretien. Créez le vôtre gratuitement.`.slice(0, 155),
    h1: `Exemple de CV ${job.label}`,
    crumbs: [HOME, HUB, { name: job.label, path: `/cv/${job.id}/` }],
    body,
    kind: 'page'
  };
}

function cvHub(data, texts) {
  const groups = families(data.JOBS).map((f) => `<section class="seo-group"><h2>${esc(familyLabel(texts, f))}</h2>${linkList(data.JOBS.filter((j) => j.family === f).map((j) => ({ href: `/cv/${j.id}/`, label: j.label })))}</section>`).join('\n');
  return {
    path: '/cv/',
    title: pageTitle('Exemples de CV par métier'),
    description: `${data.JOBS.length} exemples de CV par métier, avec les compétences à mettre et nos conseils. Créez votre CV gratuitement avec XMS.CREAT.`,
    h1: 'Exemples de CV par métier',
    crumbs: [HOME, HUB],
    body: `<p class="seo-lead">Choisissez votre métier : vous verrez un exemple de CV, les compétences que les recruteurs cherchent et nos conseils pour le rédiger. Vous n’avez jamais fait de CV ? Pas de souci, l’outil vous guide pas à pas.</p>
${cta('Créer mon CV gratuitement', '/#inscription')}
${groups}`,
    kind: 'page'
  };
}

export const cvPages = (data, texts) => [cvHub(data, texts), ...data.JOBS.map((j) => cvPage(j, data, texts))];

builders.push(cvPages);
