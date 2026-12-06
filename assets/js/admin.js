/* Espace administrateur : membres et pages SEO. Toutes les données passent par /api/admin (contrôle côté serveur). */
(() => {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const date = s => (s ? new Date(s).toLocaleDateString('fr-FR') : '—');
  const euros = c => (c / 100).toFixed(2).replace('.', ',') + ' €';
  const OFFER = { plus: 'Plus', pro: 'Pro' };
  const STATUS = { PENDING: 'En attente', PAID: 'Payée', FAILED: 'Échouée', EXPIRED: 'Expirée', REFUNDED: 'Remboursée' };
  const blocked = m => m.banned_until && new Date(m.banned_until) > new Date();
  const offerLabel = m => (m.offer ? `${OFFER[m.offer]} → ${date(m.ends_at)}` : 'Essentiel');

  /* ---------- Rendu (fonctions pures, testées) ---------- */
  const tabs = cur => `<div class="admin-tabs" role="tablist">${[['membres', 'Membres'], ['trafic', 'SEO & Trafic'], ['seo', 'Pages SEO']].map(([k, l]) => `<button class="btn ${cur === k ? 'primary' : 'ghost'}" data-tab="${k}">${l}</button>`).join('')}</div>`;

  /* ---------- SEO & Trafic ---------- */
  const SCREENS = { '/': 'Accueil', '/#accueil': 'Accueil', '/#offres': 'Offres', '/#bilan': 'Bilan métier (test)', '/#inscription': 'Inscription', '/#connexion': 'Connexion', '/#cgv': 'CGV', '/#mentions': 'Mentions légales', '/#confidentialite': 'Confidentialité', '/#espace': 'Espace de travail', '/#espace-cv': 'Mes CV', '/#espace-lettres': 'Mes lettres', '/#entreprises': 'Entreprises', '/#candidatures': 'Candidatures', '/#compte': 'Mon compte' };
  const n = x => Number(x || 0).toLocaleString('fr-FR');
  const dayFr = d => { const [, mm, dd] = String(d).split('-'); return `${dd}/${mm}`; };
  function evolution(total, previous) {
    if (!previous) return { value: '—', note: 'Comparaison disponible après la première période' };
    const pct = Math.round(((total - previous) / previous) * 100);
    return { value: (pct > 0 ? '+' : pct < 0 ? '−' : '') + Math.abs(pct) + ' %', note: 'Par rapport à la période précédente' };
  }
  function trafficHtml(t) {
    const ev = evolution(t.total, t.previous);
    const daily = t.daily || [];
    const max = Math.max(1, ...daily.map(d => d.views));
    const bars = daily.map(d => `<div class="trafic-bar"><span class="trafic-val">${n(d.views)}</span><div class="trafic-track"><div class="trafic-fill" style="height:${Math.max(2, Math.round((d.views / max) * 100))}%"></div></div><span class="trafic-day">${dayFr(d.day)}</span></div>`).join('');
    const list = (rows, label) => rows && rows.length ? `<ol class="trafic-list">${rows.map(r => `<li><span>${esc(label(r))}</span><strong>${n(r.views)}</strong></li>`).join('')}</ol>` : '<p class="hint">Pas encore de données.</p>';
    const card = (title, value, note) => `<div class="trafic-card"><p class="trafic-card-title">${title}</p><p class="trafic-card-value">${value}</p><p class="hint">${note}</p></div>`;
    return `<div class="row trafic-head"><div class="admin-tabs" role="group" aria-label="Période"><button class="btn ${t.days === 7 ? 'primary' : 'ghost'}" data-days="7">7 jours</button><button class="btn ${t.days === 30 ? 'primary' : 'ghost'}" data-days="30">30 jours</button></div><button class="btn ghost" data-refresh>Actualiser</button></div>
<p class="hint">Pages vues sur xms-creat.fr, comptées de façon anonyme (sans cookie ni adresse IP). Robots exclus.</p>
<div class="trafic-cards">${card('Pages vues', n(t.total), `Sur les ${t.days} derniers jours`)}${card('Période précédente', n(t.previous), 'Pages vues sur la période comparable')}${card('Évolution', ev.value, ev.note)}</div>
<section class="trafic-box"><h2>Évolution quotidienne <small class="hint">Pages vues · heure de Paris</small></h2><div class="trafic-bars" style="grid-template-columns:repeat(${Math.max(1, daily.length)},minmax(0,1fr))">${bars}</div></section>
<div class="trafic-cols"><section class="trafic-box"><h2>Pages les plus consultées</h2>${list(t.pages, r => SCREENS[r.path] ? `${SCREENS[r.path]} (${r.path})` : r.path)}</section>
<section class="trafic-box"><h2>Sources d’arrivée</h2>${list(t.sources, r => r.source)}</section></div>`;
  }

  const testAccessHtml = cur => `<section class="card admin-test"><h2>Mon accès de test</h2><p class="hint">Essayez le site comme un client, sans payer. Le choix s’applique à votre propre compte ; vos éventuels pass achetés restent actifs.</p><div class="row">${['essentiel', 'plus', 'pro'].map(k => `<button class="btn ${k === cur ? 'primary' : 'ghost'}" aria-pressed="${k === cur}" data-test-plan="${k}">${k === 'essentiel' ? 'Essentiel' : OFFER[k]}</button>`).join('')}</div><div id="admTestMsg" aria-live="polite"></div></section>`;

  const deniedHtml = () => '<div class="wrap admin"><h1>Accès réservé</h1><p>Cette page est réservée à l’administrateur du site.</p></div>';

  function membersHtml(d, q) {
    const pages = Math.max(1, Math.ceil(d.total / d.pageSize));
    const rows = d.members.map(m => `<tr data-id="${esc(m.id)}"><td><button class="linklike" data-open="${esc(m.id)}">${esc(m.email)}</button>${blocked(m) ? ' <span class="badge">Bloqué</span>' : ''}</td><td>${esc(m.first_name || '')}</td><td>${date(m.created_at)}</td><td>${esc(offerLabel(m))}</td><td>${m.resumes}</td><td>${m.letters}</td><td>${m.ai}</td></tr>`).join('');
    return `<form class="admin-search" id="admSearch"><label for="admQ">Rechercher</label><input type="text" id="admQ" value="${esc(q)}" placeholder="e-mail ou prénom"><button class="btn">Rechercher</button><span class="hint">${d.total} membre${d.total > 1 ? 's' : ''}</span></form>
<div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>E-mail</th><th>Prénom</th><th>Inscrit le</th><th>Offre</th><th>CV</th><th>Lettres</th><th>IA</th></tr></thead><tbody>${rows || '<tr><td colspan="7">Aucun membre trouvé.</td></tr>'}</tbody></table></div>
<div class="row admin-pager"><button class="btn ghost" data-page="${d.page - 1}" ${d.page <= 1 ? 'disabled' : ''}>‹ Précédent</button><span>page ${d.page} / ${pages}</span><button class="btn ghost" data-page="${d.page + 1}" ${d.page >= pages ? 'disabled' : ''}>Suivant ›</button></div>`;
  }

  function memberHtml({ member: m, orders, passes }) {
    const ord = orders.map(o => `<tr><td>${date(o.created_at)}</td><td>${OFFER[o.offer] || esc(o.offer)}</td><td>${euros(o.amount_cents)}</td><td>${STATUS[o.status] || esc(o.status)}</td><td>${o.status === 'PAID' ? `<button class="btn ghost" data-refund="${esc(o.id)}">Marquer remboursée</button>` : ''}</td></tr>`).join('');
    const pas = passes.map(p => `<tr><td>${OFFER[p.offer] || esc(p.offer)}</td><td>${date(p.starts_at)}</td><td>${date(p.ends_at)}</td><td>${p.order_id ? 'Achat' : 'Offert'}</td></tr>`).join('');
    return `<p><button class="linklike" data-back>‹ Retour à la liste</button></p>
<h2>${esc(m.email)}${blocked(m) ? ' <span class="badge">Bloqué</span>' : ''}</h2>
<p>${esc(m.first_name || 'Sans prénom')} · inscrit le ${date(m.created_at)} · dernière connexion ${date(m.last_sign_in_at)}</p>
<p><strong>Offre :</strong> ${esc(offerLabel(m))} · ${m.resumes} CV · ${m.letters} lettre${m.letters > 1 ? 's' : ''} · ${m.ai} aide${m.ai > 1 ? 's' : ''} IA</p>
<form class="admin-actions" id="admPass"><label for="admOffer">Offrir un pass</label><select id="admOffer"><option value="plus">Plus</option><option value="pro">Pro</option></select><label for="admDays">Jours</label><input type="number" id="admDays" min="1" max="365" value="30"><button class="btn primary">Offrir un pass</button></form>
<div class="row admin-actions"><button class="btn ghost" data-block="${blocked(m) ? 'false' : 'true'}">${blocked(m) ? 'Débloquer' : 'Bloquer'}</button><button class="btn danger" data-delete="${esc(m.email)}">Supprimer le compte</button></div>
<div id="admMsg" aria-live="polite"></div>
<h3>Commandes</h3><div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>Date</th><th>Offre</th><th>Montant</th><th>Statut</th><th></th></tr></thead><tbody>${ord || '<tr><td colspan="5">Aucune commande.</td></tr>'}</tbody></table></div>
<h3>Pass</h3><div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>Offre</th><th>Début</th><th>Fin</th><th>Origine</th></tr></thead><tbody>${pas || '<tr><td colspan="4">Aucun pass.</td></tr>'}</tbody></table></div>`;
  }

  /* ---------- Éditeur SEO : champs liés au brouillon par un chemin ---------- */
  const get = (o, path) => path.split('.').reduce((x, k) => (x == null ? x : x[k]), o);
  function set(o, path, v) { const ks = path.split('.'); const last = ks.pop(); const t = ks.reduce((x, k) => (x[k] ??= /^\d+$/.test(k) ? [] : {}), o); t[last] = v; }
  const toValue = (kind, raw) => (kind === 'lines' ? raw.split('\n').map(s => s.trim()).filter(Boolean) : kind === 'paras' ? raw.split(/\n\s*\n/).map(s => s.trim()).filter(Boolean) : raw);
  const fromValue = (kind, v) => (kind === 'lines' ? (v || []).join('\n') : kind === 'paras' ? (v || []).join('\n\n') : v ?? '');
  function field(data, path, label, { kind = 'text', max, rows = 3 } = {}) {
    const v = fromValue(kind, get(data, path)); const id = 'f_' + path.replace(/\W/g, '_');
    const input = kind === 'input' ? `<input type="text" id="${id}" data-path="${esc(path)}" data-kind="${kind}" value="${esc(v)}">` : `<textarea id="${id}" rows="${rows}" data-path="${esc(path)}" data-kind="${kind}">${esc(v)}</textarea>`;
    return `<div class="admin-field"><label for="${id}">${esc(label)} <small class="hint" data-count="${esc(path)}" data-max="${max || ''}">${String(v).length}${max ? ' / ' + max : ''}</small></label>${input}</div>`;
  }

  const GUIDE_RUBRIQUES = [['cv', 'Réussir son CV'], ['lettre', 'Lettre de motivation'], ['candidature', 'Candidature et entretien'], ['emploi', 'Trouver un emploi']];
  const SEO_TABS = [['metiers', 'Métiers', 'seo/metiers.json'], ['familles', 'Secteurs', 'seo/familles.json'], ['bilan', 'Bilan', 'seo/bilan.json'], ['guides', 'Guides', 'seo/guides.json']];

  function seoFormHtml(tab, data, sel) {
    if (tab === 'metiers') {
      const ids = Object.keys(data); const id = ids.includes(sel) ? sel : ids[0];
      return { id, path: `/cv/${id}/`, html: `<label for="admSel">Métier</label><select id="admSel">${ids.map(k => `<option value="${esc(k)}" ${k === id ? 'selected' : ''}>${esc(k)}</option>`).join('')}</select>
<h3>Page CV</h3>${field(data, `${id}.cvIntro`, 'Introduction', { rows: 4 })}${field(data, `${id}.cvResume`, 'Profil de l’exemple', { kind: 'input' })}${[0, 1, 2].map(i => field(data, `${id}.cvTips.${i}`, `Conseil ${i + 1}`, { rows: 2 })).join('')}${field(data, `${id}.exemple.prenom`, 'Prénom de l’exemple', { kind: 'input' })}${field(data, `${id}.exemple.ville`, 'Ville de l’exemple', { kind: 'input' })}${field(data, `${id}.exemple.poste`, 'Intitulé du poste de l’exemple (accordé au prénom)', { kind: 'input' })}<h4>Questions fréquentes de la page CV</h4>${[0, 1].map(i => field(data, `${id}.cvFaq.${i}.q`, `Question ${i + 1}`, { kind: 'input' }) + field(data, `${id}.cvFaq.${i}.a`, `Réponse ${i + 1}`, { rows: 3 })).join('')}
<h3>Page lettre</h3>${field(data, `${id}.lettreIntro`, 'Introduction')}${field(data, `${id}.lettreRecruteur`, 'Ce que le recruteur veut lire')}${field(data, `${id}.lettreExperimente`, 'Si vous avez déjà de l’expérience')}${field(data, `${id}.lettreExemple`, 'Exemple de lettre avec expérience (une ligne vide entre deux paragraphes)', { kind: 'paras', rows: 10 })}${field(data, `${id}.lettrePhrases`, 'Phrases à reprendre (une par ligne)', { kind: 'lines', rows: 4 })}<h4>Questions fréquentes de la page lettre</h4>${[0, 1, 2].map(i => field(data, `${id}.lettreFaq.${i}.q`, `Question ${i + 1}`, { kind: 'input' }) + field(data, `${id}.lettreFaq.${i}.a`, `Réponse ${i + 1}`, { rows: 3 })).join('')}` };
    }
    if (tab === 'familles') {
      const ids = Object.keys(data); const id = ids.includes(sel) ? sel : ids[0];
      return { id, path: `/entreprises-qui-recrutent/${id}/`, html: `<label for="admSel">Secteur</label><select id="admSel">${ids.map(k => `<option value="${esc(k)}" ${k === id ? 'selected' : ''}>${esc(data[k].label)}</option>`).join('')}</select>
${field(data, `${id}.label`, 'Nom du secteur', { kind: 'input' })}${field(data, `${id}.intro`, 'Introduction', { rows: 4 })}${field(data, `${id}.qualites`, 'Qualités citées dans la lettre d’exemple (ex. « le sens du contact et la rigueur »)', { kind: 'input' })}${field(data, `${id}.ouRecruter`, 'Où recrutent les entreprises (une ligne par élément)', { kind: 'lines', rows: 5 })}${field(data, `${id}.conseils`, 'Nos conseils pour être recruté (un par ligne)', { kind: 'lines', rows: 5 })}<h4>Questions fréquentes</h4>${[0, 1].map(i => field(data, `${id}.faq.${i}.q`, `Question ${i + 1}`, { kind: 'input' }) + field(data, `${id}.faq.${i}.a`, `Réponse ${i + 1}`, { rows: 3 })).join('')}` };
    }
    if (tab === 'bilan') return { id: null, path: '/bilan-metier/', html: `${field(data, 'intro', 'Introduction', { rows: 4 })}${field(data, 'pourQui', 'Pour qui ?', { rows: 3 })}${field(data, 'limites', 'Ce que le bilan ne fait pas', { rows: 3 })}` };
    const i = Math.min(Math.max(0, Number(sel) || 0), Math.max(0, data.length - 1)); const g = data[i];
    const pick = `<label for="admSel">Guide</label><select id="admSel">${data.map((x, k) => `<option value="${k}" ${k === i ? 'selected' : ''}>${esc(x.title)}</option>`).join('')}</select> <button class="btn ghost" data-guide="new">Nouveau guide</button>`;
    if (!g) return { id: 0, path: '/guides/', html: pick };
    const sections = g.sections.map((s, k) => `<fieldset class="admin-section"><legend>Section ${k + 1}</legend>${field(data, `${i}.sections.${k}.h2`, 'Titre de la section', { kind: 'input' })}${field(data, `${i}.sections.${k}.paragraphs`, 'Paragraphes (une ligne vide entre deux paragraphes)', { kind: 'paras', rows: 6 })}<div class="row"><button class="btn ghost" data-sec="up" data-k="${k}" ${k === 0 ? 'disabled' : ''}>Monter</button><button class="btn ghost" data-sec="down" data-k="${k}" ${k === g.sections.length - 1 ? 'disabled' : ''}>Descendre</button><button class="btn ghost" data-sec="del" data-k="${k}">Retirer la section</button></div></fieldset>`).join('');
    return { id: i, path: `/guides/${g.slug}/`, html: `${pick}
${field(data, `${i}.title`, 'Titre', { kind: 'input', max: 60 })}<div class="admin-field"><label for="f_cat">Rubrique de l’espace conseils</label><select id="f_cat" data-path="${i}.category" data-kind="input">${GUIDE_RUBRIQUES.map(([k, l]) => `<option value="${k}"${(g.category || 'emploi') === k ? ' selected' : ''}>${l}</option>`).join('')}</select></div>${field(data, `${i}.slug`, 'Adresse (après /guides/)', { kind: 'input' })}${field(data, `${i}.description`, 'Description pour Google', { rows: 2, max: 155 })}${field(data, `${i}.intro`, 'Introduction', { rows: 4 })}
<p class="hint">Lien vers une autre page : [texte du lien](/cv/vendeur/)</p>${sections}
<div class="row"><button class="btn ghost" data-sec="add">Ajouter une section</button><button class="btn danger" data-guide="del">Retirer ce guide</button></div>` };
  }

  const slugify = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);

  /* ---------- Montage ---------- */
  function mount(app, { getToken }) {
    const api = async (path, { method = 'GET', body } = {}) => {
      const token = await getToken();
      const r = await fetch('/api/admin/' + path, { method, headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) });
      const data = await r.json().catch(() => ({}));
      return { status: r.status, data };
    };
    const OFFER_KEY = 'xms-admin-test-offer';
    const remembered = (() => { try { const v = localStorage.getItem(OFFER_KEY); return ['essentiel', 'plus', 'pro'].includes(v) ? v : null; } catch (e) { return null; } })();
    const st = { tab: 'membres', q: '', page: 1, seo: null, seoTab: 'metiers', sel: null, testOffer: remembered };
    const keepOffer = o => { st.testOffer = o; try { localStorage.setItem(OFFER_KEY, o); } catch (e) {} };
    // Offre de l'administrateur : chargée une fois, en même temps que la première liste, puis gardée entre les onglets.
    const shell = inner => `<div class="wrap admin"><h1>Administration</h1><div id="admTest">${st.testOffer ? testAccessHtml(st.testOffer) : '<section class="card admin-test"><h2>Mon accès de test</h2><p class="hint">Chargement de votre accès…</p></section>'}</div>${tabs(st.tab)}<div id="admBody">${inner}</div></div>`;
    let offerP = null;
    const loadOffer = () => offerP || (offerP = getToken().then(token => fetch('/api/mon-offre', { headers: { Authorization: 'Bearer ' + token } })).then(x => x.json()).then(r => { keepOffer(r.offer || 'essentiel'); }).catch(() => { if (!st.testOffer) st.testOffer = 'essentiel'; }));
    function bindTestAccess(note) {
      const box = app.querySelector('#admTest'); if (!box || !st.testOffer) return;
      box.innerHTML = testAccessHtml(st.testOffer);
      if (note) box.querySelector('#admTestMsg').innerHTML = `<div class="okmsg">${esc(note)}</div>`;
      box.querySelectorAll('[data-test-plan]').forEach(b => { b.onclick = async () => {
        b.disabled = true;
        const x = await api('mon-acces', { method: 'POST', body: { offer: b.dataset.testPlan } });
        if (x.status !== 200) { b.disabled = false; box.querySelector('#admTestMsg').innerHTML = `<div class="note">${esc(x.data.error || 'Changement impossible.')}</div>`; return; }
        keepOffer(b.dataset.testPlan);
        bindTestAccess(`Votre compte est maintenant en ${b.textContent}. Rechargez la page pour voir le site comme un client ${b.textContent}.`);
      }; });
    }
    // Affiche tout de suite la dernière offre connue, puis la vérifie une fois par visite auprès du serveur.
    const showTestAccess = () => { if (st.testOffer) bindTestAccess(); return loadOffer().then(() => bindTestAccess()); };
    const msg = (text, okMsg) => { const m = app.querySelector('#admMsg'); if (m) m.innerHTML = `<div class="${okMsg ? 'okmsg' : 'note'}">${esc(text)}</div>`; };
    const bindTabs = () => app.querySelectorAll('[data-tab]').forEach(b => { b.onclick = () => { st.tab = b.dataset.tab; st.tab === 'membres' ? showList() : st.tab === 'trafic' ? showTraffic() : showSeo(); }; });
    st.days = 7;
    async function showTraffic() {
      app.innerHTML = shell('<p>Chargement…</p>'); bindTabs(); showTestAccess();
      const r = await api('trafic?jours=' + st.days);
      if (r.status === 403 || r.status === 401) { app.innerHTML = deniedHtml(); return; }
      if (r.status !== 200) { app.querySelector('#admBody').innerHTML = `<div class="note">${esc(r.data.error || 'Erreur.')}</div>`; return; }
      app.querySelector('#admBody').innerHTML = trafficHtml(r.data);
      app.querySelectorAll('[data-days]').forEach(b => { b.onclick = () => { st.days = Number(b.dataset.days); showTraffic(); }; });
      app.querySelector('[data-refresh]').onclick = showTraffic;
    }

    async function showList() {
      app.innerHTML = shell('<p>Chargement…</p>'); bindTabs(); showTestAccess();
      const r = await api(`membres?q=${encodeURIComponent(st.q)}&page=${st.page}`);
      if (r.status === 403 || r.status === 401) { app.innerHTML = deniedHtml(); return; }
      if (r.status !== 200) { app.querySelector('#admBody').innerHTML = `<div class="note">${esc(r.data.error || 'Erreur.')}</div>`; return; }
      app.querySelector('#admBody').innerHTML = membersHtml(r.data, st.q);
      app.querySelector('#admSearch').onsubmit = e => { e.preventDefault(); st.q = app.querySelector('#admQ').value.trim(); st.page = 1; showList(); };
      app.querySelectorAll('[data-page]').forEach(b => { b.onclick = () => { st.page = Number(b.dataset.page); showList(); }; });
      app.querySelectorAll('[data-open]').forEach(b => { b.onclick = () => showMember(b.dataset.open); });
    }

    async function showMember(id, note) {
      const r = await api('membres/' + encodeURIComponent(id));
      if (r.status !== 200) { msg(r.data.error || 'Erreur.'); return; }
      app.querySelector('#admBody').innerHTML = memberHtml(r.data);
      if (note) msg(note, true);
      const act = async (call, done) => { const x = await call(); if (x.status >= 200 && x.status < 300) done ? done() : showMember(id, 'C’est fait.'); else msg(x.data.error || 'L’action a échoué.'); };
      app.querySelector('[data-back]').onclick = showList;
      app.querySelector('#admPass').onsubmit = e => { e.preventDefault(); act(() => api(`membres/${id}/pass`, { method: 'POST', body: { offer: app.querySelector('#admOffer').value, days: Number(app.querySelector('#admDays').value) } })); };
      app.querySelector('[data-block]').onclick = e => { const b = e.target.dataset.block === 'true'; if (confirm(b ? 'Bloquer ce compte ? La personne ne pourra plus se connecter.' : 'Débloquer ce compte ?')) act(() => api(`membres/${id}/bloquer`, { method: 'POST', body: { blocked: b } })); };
      app.querySelector('[data-delete]').onclick = e => { const em = e.target.dataset.delete; const typed = prompt(`Suppression définitive du compte et de ses documents.\nPour confirmer, tapez l’e-mail : ${em}`); if (typed === null) return; if (typed.trim().toLowerCase() !== em.toLowerCase()) { msg('E-mail différent : rien n’a été supprimé.'); return; } act(() => api(`membres/${id}`, { method: 'DELETE' }), () => { st.page = 1; showList(); }); };
      app.querySelectorAll('[data-refund]').forEach(b => { b.onclick = () => { if (confirm('Avez-vous déjà remboursé cette commande dans SumUp ? Le pass lié sera retiré.')) act(() => api(`commandes/${encodeURIComponent(b.dataset.refund)}/rembourser`, { method: 'POST', body: {} })); }; });
    }

    async function showSeo(note) {
      app.innerHTML = shell('<p>Chargement…</p>'); bindTabs(); showTestAccess();
      if (!st.seo) {
        const r = await api('seo');
        if (r.status === 403 || r.status === 401) { app.innerHTML = deniedHtml(); return; }
        if (r.status !== 200) { app.querySelector('#admBody').innerHTML = `<div class="note">${esc(r.data.error || 'Erreur.')}</div>`; return; }
        st.seo = r.data.files;
      }
      renderSeo(note);
    }

    function renderSeo(note) {
      const [, , file] = SEO_TABS.find(t => t[0] === st.seoTab);
      const data = st.seo[file].data;
      const form = seoFormHtml(st.seoTab, data, st.sel);
      st.sel = form.id;
      app.querySelector('#admBody').innerHTML = `<div class="admin-tabs">${SEO_TABS.map(([k, l]) => `<button class="btn ${k === st.seoTab ? 'primary' : 'ghost'}" data-seotab="${k}">${l}</button>`).join('')}</div>
<div class="admin-seo">${form.html}</div>
<div class="row admin-actions"><button class="btn ghost" id="admPreview">Aperçu</button><button class="btn primary" id="admPublish">Publier</button><button class="btn ghost" id="admHistory">Historique</button></div>
<div id="admMsg" aria-live="polite"></div><div id="admExtra"></div>`;
      if (note) msg(note, true);
      app.querySelectorAll('[data-seotab]').forEach(b => { b.onclick = () => { st.seoTab = b.dataset.seotab; st.sel = null; renderSeo(); }; });
      const sel = app.querySelector('#admSel'); if (sel) sel.onchange = () => { st.sel = sel.value; renderSeo(); };
      app.querySelectorAll('[data-path]').forEach(el => {
        el.oninput = () => {
          set(data, el.dataset.path, toValue(el.dataset.kind, el.value));
          const c = app.querySelector(`[data-count="${CSS.escape(el.dataset.path)}"]`);
          if (c) { const max = Number(c.dataset.max) || 0; c.textContent = el.value.length + (max ? ' / ' + max : ''); c.classList.toggle('over', !!max && el.value.length > max); }
        };
      });
      const g = st.seoTab === 'guides' ? data[st.sel] : null;
      app.querySelectorAll('[data-sec]').forEach(b => { b.onclick = () => {
        const k = Number(b.dataset.k), s = g.sections, a = b.dataset.sec;
        if (a === 'add') s.push({ h2: 'Nouvelle section', paragraphs: ['Votre texte ici.'] });
        if (a === 'del') { if (s.length <= 1) { msg('Un guide garde au moins une section.'); return; } s.splice(k, 1); }
        if (a === 'up') [s[k - 1], s[k]] = [s[k], s[k - 1]];
        if (a === 'down') [s[k + 1], s[k]] = [s[k], s[k + 1]];
        renderSeo();
      }; });
      app.querySelectorAll('[data-guide]').forEach(b => { b.onclick = () => {
        if (b.dataset.guide === 'new') {
          const title = prompt('Titre du nouveau guide ?'); if (!title) return;
          let slug = slugify(title); while (data.some(x => x.slug === slug)) slug += '-2';
          data.push({ slug, category: 'emploi', title: title.trim(), description: 'Décrivez ce guide en une phrase pour Google.', intro: 'Introduction du guide.', sections: [{ h2: 'Première partie', paragraphs: ['Votre texte ici.'] }] });
          st.sel = data.length - 1; renderSeo('Guide ajouté au brouillon. Complétez-le, puis publiez.');
        } else if (confirm('Retirer ce guide du site ? Les liens vers lui dans les autres textes devront être retirés aussi.')) { data.splice(st.sel, 1); st.sel = 0; renderSeo('Guide retiré du brouillon. Publiez pour l’appliquer.'); }
      }; });
      const content = () => JSON.stringify(data, null, 1) + '\n';
      app.querySelector('#admPreview').onclick = async () => {
        const path = st.seoTab === 'guides' && data[st.sel] ? `/guides/${data[st.sel].slug}/` : form.path;
        const r = await api('seo/apercu', { method: 'POST', body: { file, content: content(), path } });
        if (r.status !== 200) { msg(r.data.error || 'Aperçu impossible.'); return; }
        const box = app.querySelector('#admExtra'); box.innerHTML = '<iframe class="admin-preview" sandbox title="Aperçu de la page"></iframe>';
        box.querySelector('iframe').srcdoc = r.data.html; msg('');
      };
      app.querySelector('#admPublish').onclick = async () => {
        const r = await api('seo/publier', { method: 'POST', body: { file, content: content(), sha: st.seo[file].sha } });
        if (r.status !== 200) { msg(r.data.error || 'Publication impossible.'); return; }
        st.seo[file].sha = r.data.sha; msg('Publié. La page sera en ligne dans 1 à 2 minutes.', true);
      };
      app.querySelector('#admHistory').onclick = async () => {
        const r = await api('seo/historique?file=' + encodeURIComponent(file));
        if (r.status !== 200) { msg(r.data.error || 'Historique indisponible.'); return; }
        const box = app.querySelector('#admExtra');
        box.innerHTML = `<h3>Versions précédentes</h3><ul class="admin-history">${r.data.versions.map(v => `<li>${date(v.date)} · ${esc((v.message || '').split('\n')[0])} <button class="btn ghost" data-restore="${esc(v.sha)}">Restaurer</button></li>`).join('')}</ul>`;
        box.querySelectorAll('[data-restore]').forEach(b => { b.onclick = async () => {
          if (!confirm('Remettre cette version en ligne ?')) return;
          const x = await api('seo/restaurer', { method: 'POST', body: { file, commit: b.dataset.restore, sha: st.seo[file].sha } });
          if (x.status !== 200) { msg(x.data.error || 'Restauration impossible.'); return; }
          st.seo = null; showSeo('Version restaurée. Elle sera en ligne dans 1 à 2 minutes.');
        }; });
      };
    }

    showList();
  }

  window.XMS_ADMIN = Object.freeze({ mount, trafficHtml, testAccessHtml, membersHtml, memberHtml, deniedHtml, seoFormHtml });
})();
