/* Espace de travail : vue d'ensemble (accueil, progression, documents, à faire, outils). */
(() => {
  window.XMS_VIEWS = window.XMS_VIEWS || {};
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const date = s => new Date(s).toLocaleDateString('fr-FR');
  const dayMonth = iso => { const [, m, d] = String(iso).split('-'); return d && m ? `${d}/${m}` : ''; };
  const STATUS = { a_envoyer: 'À envoyer', envoyee: 'Envoyée', relance: 'Relancée', entretien: 'Entretien', refus: 'Refus', acceptee: 'Acceptée' };
  const OFFER = { essentiel: 'Essentiel', plus: 'Plus', pro: 'Pro' };
  const closed = a => ['refus', 'acceptee'].includes(a.status);
  const addDays = (iso, n) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

  const ICONS = {
    bilan: '<path d="M12 3a9 9 0 1 0 9 9"/><path d="M12 7v5l3 2"/><path d="M16 3h5v5"/>',
    entreprises: '<path d="M4 21V5l8-2v18"/><path d="M12 9h8v12"/><path d="M7 8h2M7 12h2M7 16h2M15 13h2M15 17h2"/>',
    candidatures: '<path d="M4 6h16v12H4z"/><path d="m4 7 8 6 8-6"/>',
    entretien: '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="m16 10 5-3v10l-5-3"/>',
    analyse: '<circle cx="11" cy="11" r="6"/><path d="m20 20-4.5-4.5"/>',
    conseils: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>'
  };
  const icon = k => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[k]}</svg>`;

  const doc = (row, kind, thumb, full = true) => `<article class="ws-doc" data-id="${esc(row.id)}" data-kind="${kind}">
  <button class="ws-thumb" data-act="open" aria-label="Ouvrir ${esc(row.title)}">${thumb ? `<div class="ws-scale">${thumb}</div>` : '<div class="thumb-blank"></div>'}</button>
  <div class="ws-meta"><strong data-title>${esc(row.title)}</strong><span>Modifié le ${date(row.updated_at)}</span></div>
  <div class="doc-actions"><button class="btn ghost" data-act="open">Ouvrir</button>${full ? `<details class="ws-more"><summary aria-label="Autres actions pour ${esc(row.title)}">•••</summary><div class="ws-menu"><button type="button" data-act="dup">Dupliquer</button><button type="button" data-act="ren">Renommer</button><button type="button" class="danger" data-act="del">Supprimer</button></div></details>` : ''}</div>
</article>`;
  const tile = (act, label) => `<button class="ws-new" data-act="${act}"><span aria-hidden="true">+</span>${label}</button>`;

  /* Grille de documents d’un seul type, pour les onglets CV et Lettres (ouverture seulement). */
  window.XMS_VIEWS.newTile = (act, label) => tile(act, label);
  window.XMS_VIEWS.emptyDocs = kind => {
    const cv = kind === 'cv';
    return `<div class="card ws-empty"><span class="ws-ico ${cv ? 'ico-bilan' : 'ico-entretien'}" aria-hidden="true">${icon(cv ? 'conseils' : 'candidatures')}</span><div><strong>${cv ? 'Aucun CV enregistré pour l’instant.' : 'Aucune lettre enregistrée pour l’instant.'}</strong><p class="hint">${cv ? 'L’assistant vous guide pas à pas, comptez une dizaine de minutes.' : 'Partez d’un exemple ou laissez l’assistant vous proposer un texte adapté à l’offre.'}</p></div><button class="btn primary" type="button" data-act="${cv ? 'new-cv' : 'new-letter'}">${cv ? 'Créer mon premier CV' : 'Écrire ma première lettre'}</button></div>`;
  };
  window.XMS_VIEWS.docCards = (rows, kind, thumbs) => rows.map(r => doc(r, kind, thumbs[r.id], false)).join('');

  function steps({ resumes, letters, applications, interviewStarted }) {
    const list = [
      { done: resumes.length > 0, title: 'Mon CV', text: resumes.length ? `${resumes.length} CV enregistré${resumes.length > 1 ? 's' : ''}` : 'Créez-le avec l’assistant', act: '<button class="ws-step-go" data-act="new-cv">Créer mon CV</button>' },
      { done: letters.length > 0, title: 'Ma lettre', text: letters.length ? `${letters.length} lettre${letters.length > 1 ? 's' : ''}` : 'Adaptée à chaque offre', act: '<button class="ws-step-go" data-act="new-letter">Écrire une lettre</button>' },
      { done: (applications || []).length > 0, title: 'Mes candidatures', text: (applications || []).length ? `${applications.length} suivie${applications.length > 1 ? 's' : ''}` : 'Notez où vous postulez', act: '<a class="ws-step-go" href="#candidatures">Noter une candidature</a>' },
      { done: !!interviewStarted, title: 'Mon entretien', text: interviewStarted ? 'Entraînement commencé' : 'Entraînez-vous en vidéo', act: '<a class="ws-step-go" href="#entretien">S’entraîner</a>' }
    ];
    const next = list.findIndex(s => !s.done);
    const done = list.filter(s => s.done).length;
    return { next, done, html: `<section class="ws-progress card" aria-label="Votre progression"><div class="ws-progress-head"><h2>Votre parcours</h2><span>${done} étape${done > 1 ? 's' : ''} sur 4</span></div><div class="ws-bar" aria-hidden="true"><i style="width:${done * 25}%"></i></div>
<ol class="ws-steps">${list.map((s, i) => `<li class="${s.done ? 'is-done' : i === next ? 'is-next' : ''}"><span class="ws-dot" aria-hidden="true">${s.done ? '✓' : i + 1}</span><div><strong>${s.title}</strong><small>${s.done ? s.text : i === next ? s.act : s.text}</small></div>${s.done ? '<span class="sr">(fait)</span>' : ''}</li>`).join('')}</ol></section>` };
  }

  function nextMessage(next, empty) {
    if (empty) return 'Votre espace est prêt. Commencez par votre CV.';
    return ['Commencez par votre CV : l’assistant vous guide pas à pas.', 'Votre CV est prêt. Prochaine étape : une lettre de motivation.', 'Notez vos candidatures pour ne jamais oublier une relance.', 'Préparez votre entretien avec un recruteur en vidéo.'][next] || 'Tout est en place. Bonne recherche, et bon courage !';
  }

  function planChip(plan) {
    if (!plan || plan.error) return '';
    const name = OFFER[plan.offer || 'essentiel'];
    const until = plan.offer && plan.ends_at ? ` · jusqu’au ${date(plan.ends_at)}` : '';
    const ai = plan.ai ? ` · aide IA ${plan.ai.used}/${plan.ai.limit}` : '';
    const link = plan.offer === 'pro' ? '<a href="#compte">Mon offre</a>' : '<a href="#offres">Voir les offres</a>';
    return `<p class="ws-plan"><span>Offre ${name}${until}${ai}</span>${link}</p>`;
  }

  function todo({ applications, plan, today }) {
    const pro = plan && plan.offer === 'pro';
    if (!applications) return '';
    if (!applications.length) {
      return `<section class="card ws-side"><h2>À faire</h2>${pro ? '<p class="hint">Aucune candidature notée pour l’instant.</p><a class="btn ghost" href="#candidatures">Ajouter une candidature</a>' : '<p class="hint">Avec l’offre Pro, suivez vos candidatures et recevez un e-mail le jour de chaque relance.</p><a class="btn ghost" href="#offres">Découvrir Pro</a>'}</section>`;
    }
    const open = applications.filter(a => !closed(a));
    const due = open.filter(a => a.follow_up_on && a.follow_up_on <= today);
    const soon = open.filter(a => a.follow_up_on && a.follow_up_on > today && a.follow_up_on <= addDays(today, 7)).sort((a, b) => a.follow_up_on.localeCompare(b.follow_up_on));
    const recent = applications.slice(0, 3);
    const item = (a, extra) => `<li><a href="#candidatures"><strong>${esc(a.company)}</strong>${a.job_title ? ` · ${esc(a.job_title)}` : ''}</a>${extra}</li>`;
    return `<section class="card ws-side"><h2>À faire</h2>
${due.length ? `<p class="ws-due">${due.length} relance${due.length > 1 ? 's' : ''} à faire aujourd’hui</p><ul class="ws-list">${due.map(a => item(a, '<span class="ws-tag hot">À relancer</span>')).join('')}</ul>` : '<p class="hint">Aucune relance en retard. Bravo !</p>'}
${soon.length ? `<h3>Cette semaine</h3><ul class="ws-list">${soon.map(a => item(a, `<span class="ws-tag">le ${dayMonth(a.follow_up_on)}</span>`)).join('')}</ul>` : ''}
<h3>Dernières candidatures</h3><ul class="ws-list">${recent.map(a => item(a, `<span class="ws-tag st-${esc(a.status)}">${STATUS[a.status] || esc(a.status)}</span>`)).join('')}</ul>
<a class="ws-more-link" href="#candidatures">Toutes mes candidatures →</a></section>`;
  }

  function tools(plan) {
    const offer = (plan && !plan.error && plan.offer) || 'essentiel';
    const has = need => need === 'all' || (need === 'plus' ? offer === 'plus' || offer === 'pro' : offer === 'pro');
    const list = [
      ['bilan', '#bilan', 'Bilan métier', 'Trouver les métiers faits pour vous', 'all'],
      ['entretien', '#entretien', 'Entretien vidéo', 'S’entraîner avec un recruteur', 'plus'],
      ['entreprises', '#entreprises', 'Entreprises', 'Celles qui recrutent près de chez vous', 'plus'],
      ['analyse', '#espace-analyse', 'Analyse d’offre', 'Comparer une offre à votre CV', 'pro'],
      ['candidatures', '#candidatures', 'Candidatures', 'Suivi et rappels de relance', 'pro'],
      ['conseils', '/guides/', 'Conseils', 'Guides CV, lettre et entretien', 'all']
    ];
    return `<section class="card ws-side"><h2>Vos outils</h2><div class="ws-tools">${list.map(([k, href, t, d, need]) => `<a class="ws-tool" href="${href}"><span class="ws-ico ico-${k}">${icon(k)}</span><span><strong>${t}${has(need) ? '' : ` <em class="ws-badge">${need === 'plus' ? 'Plus' : 'Pro'}</em>`}</strong><small>${d}</small></span></a>`).join('')}</div></section>`;
  }

  window.XMS_VIEWS.workspace = ({ name, resumes, letters, thumbs, applications = null, plan = null, interviewStarted = false, today = new Date().toISOString().slice(0, 10) }) => {
    const empty = !resumes.length && !letters.length;
    const st = steps({ resumes, letters, applications, interviewStarted });
    const head = `<section class="ws-head ws-hero"><div><p class="ws-eyebrow">Espace de travail</p><h1>${name ? 'Bonjour ' + esc(name) : 'Bonjour'}</h1><p>${nextMessage(st.next, empty)}</p>${planChip(plan)}</div><div class="row"><button class="btn ghost" data-act="new-letter">Nouvelle lettre</button><button class="btn primary" data-act="new-cv">Nouveau CV</button></div></section>`;
    return `<div class="wrap ws-page">${XMS_LAYOUT.subTabs('espace')}${head}${st.html}
<div class="ws-layout"><div class="ws-main">
<div class="ws-section-head"><h2 class="ws-title">Mes CV</h2>${resumes.length ? `<span>${resumes.length}</span>` : ''}</div><div class="ws-grid">${resumes.map(r => doc(r, 'cv', thumbs[r.id])).join('')}${tile('new-cv', 'Nouveau CV')}</div>
<div class="ws-section-head"><h2 class="ws-title">Mes lettres de motivation</h2>${letters.length ? `<span>${letters.length}</span>` : ''}</div><div class="ws-grid">${letters.map(l => doc(l, 'letter', thumbs[l.id])).join('')}${tile('new-letter', 'Nouvelle lettre')}</div>
</div><aside class="ws-aside">${todo({ applications, plan, today })}${tools(plan)}</aside></div></div>`;
  };
})();
