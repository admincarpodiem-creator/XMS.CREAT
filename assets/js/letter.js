/* Onglet Lettres de l'espace de travail : rédaction et aperçu de la lettre de motivation. */
(() => {
  const { LETTERS, STAGE_LETTERS, LEVELS } = window.XMS_DATA;
  const isStage = l => l?.kind === 'stage';
  /** « de vendeur », mais « d’assistante » devant une voyelle ou un h. */
  const deOf = w => (/^[aeiouyhàâéèêëîïôûü]/i.test(w) ? 'd’' : 'de ') + w;
  /** « Baccalauréat pro » → « baccalauréat pro », mais « BTS » reste « BTS ». */
  const lowerFirst = s => !s ? '' : /^.[a-zà-ÿ]/.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s;
  const tplsFor = (kind, level) => kind === 'stage' ? STAGE_LETTERS : (LETTERS[level] || LETTERS.intermediaire);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $ = s => document.querySelector(s);

  /* ---------- Contenu ---------- */
  function joinQualities(q) { q = q.slice(0, 3).map(x => x.charAt(0).toLowerCase() + x.slice(1)); return q.length < 2 ? q.join('') : q.slice(0, -1).join(', ') + ' et ' + q[q.length - 1]; }
  function keyExperience(r) {
    const xp = r.experiences.find(e => e.title), ed = r.education.find(e => e.title);
    const xpPhrase = e => (r.level === 'debutant' ? 'mon expérience ' + deOf(e.title.toLowerCase()) : e.title.toLowerCase()) + (e.employer ? ' chez ' + e.employer : '');
    if (r.level === 'debutant') { if (ed) return 'ma formation « ' + ed.title + ' »' + (ed.school ? ' (' + ed.school + ')' : ''); if (xp) return xpPhrase(xp); return ''; }
    return xp ? xpPhrase(xp) : '';
  }
  /** Lettre de stage : « ma formation … » ou « mon expérience de … », quel que soit le niveau (l’expérience d’abord pour une reconversion). */
  function stageExperience(r) {
    const xp = r.experiences.find(e => e.title), ed = r.education.find(e => e.title);
    const f = ed && 'ma formation « ' + ed.title + ' »' + (ed.school ? ' (' + ed.school + ')' : ''), x = xp && 'mon expérience ' + deOf(xp.title.toLowerCase()) + (xp.employer ? ' chez ' + xp.employer : '');
    return (r.level === 'debutant' ? f || x : x || f) || '';
  }
  function buildLetter(r, target, templateId, kind = 'emploi') {
    const stage = kind === 'stage';
    const tpls = tplsFor(kind, r.level), t = tpls.find(x => x.id === templateId) || tpls[0];
    const xp = stage ? stageExperience(r) : keyExperience(r);
    const period = String(target.period || '').trim();
    const vals = {
      formation: lowerFirst(r.education.find(e => e.title)?.title) || 'formation', periode: period ? ' ' + period : '',
      poste: (target.jobTitle || '').trim() || r.targetJob.title || '…', entreprise: (target.company || '').trim() || 'votre entreprise', experienceCle: xp,
      qualites: joinQualities(r.qualities) || 'sérieux, motivation et envie d’apprendre', prenom: r.identity.firstName, nom: r.identity.lastName
    };
    const paragraphs = t.paragraphs.filter(p => !(p.includes('{experienceCle}') && !xp)).map(p => p.replace(/\{(\w+)\}/g, (m, k) => vals[k] ?? ''));
    return { schemaVersion: 1, level: r.level, ...(stage ? { kind: 'stage' } : {}), target: { ...target }, templateId: t.id, paragraphs };
  }
  function letterHtml(l, r) {
    const id = r?.identity || l.sender || {};
    const name = [id.firstName, id.lastName].filter(Boolean).join(' ');
    const today = new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
    const job = l.target?.jobTitle || r?.targetJob?.title || '…';
    return `<div class="page fixed"><div class="letter"><div class="from"><strong>${esc(name)}</strong><br>${[id.city, id.phone, id.email].filter(Boolean).map(esc).join('<br>')}</div>
 <div class="to">${l.target?.company ? `<strong>${esc(l.target.company)}</strong><br>` : ''}À l’attention du service recrutement</div>
 <div class="date">${id.city ? 'À ' + esc(id.city) + ', l' : 'L'}e ${today}</div>
 <div class="obj">${isStage(l) ? `Objet : demande de stage${job !== '…' ? ' – ' + esc(job) : ''}${l.target?.period ? ' (' + esc(l.target.period) + ')' : ''}` : `Objet : candidature au poste de ${esc(job)}`}</div>
 <p>Madame, Monsieur,</p>${(l.paragraphs || []).filter(p => p.trim()).map(p => `<p>${esc(p)}</p>`).join('')}
 <div class="sign">${esc(name)}</div></div></div>`;
  }

  /* ---------- Éditeur ---------- */
  let ctx = null, app = null, mode = 'home', pending = null, pendingTarget = null, homeGen = 0;
  const blankLetter = (level, kind = 'emploi') => ({ schemaVersion: 1, level, ...(kind === 'stage' ? { kind } : {}), target: { jobTitle: '', company: '', adText: '', ...(kind === 'stage' ? { period: '' } : {}) }, templateId: tplsFor(kind, level)[0].id, paragraphs: ['', '', ''], sender: { firstName: '', lastName: '', city: '', phone: '', email: '' } });

  function scale() {
    const pv = $('#lpv'); if (!pv) return; const p = pv.firstElementChild; if (!p) return;
    const sc = Math.min(1, (pv.parentElement.clientWidth - 24) / p.offsetWidth);
    pv.style.transform = `scale(${sc})`; pv.style.width = p.offsetWidth + 'px'; pv.parentElement.style.height = p.offsetHeight * sc + 24 + 'px';
  }

  function viewHome() {
    const gen = ++homeGen, L = ctx.getL();
    app.innerHTML = `${XMS_LAYOUT.subTabs('espace-lettres')}<div class="ex-head ws-hero list-hero"><div><p class="ws-eyebrow">Espace de travail</p><h1 class="cv-h">Mes lettres</h1><p>Reprenez une lettre enregistrée, partez d’un exemple ou écrivez-en une nouvelle.</p></div><div class="row"><button class="btn ghost" type="button" data-act="examples">Partir d’un exemple</button><button class="btn ghost" type="button" data-act="new-stage">Lettre de stage</button><button class="btn primary" type="button" data-act="new-letter">Nouvelle lettre</button></div></div>
 ${L ? `<div class="card resume-card ws-resume"><div><span class="ws-resume-tag">Reprendre là où vous en étiez</span><strong>${esc(L.title || (isStage(L) ? 'Lettre de stage ' : 'Lettre ') + (L.target?.jobTitle || '') + (L.target?.company ? ' — ' + L.target.company : ''))}</strong><p class="hint">${L.remoteId ? 'Dernière lettre ouverte' : 'Brouillon non enregistré'} sur cet appareil.</p></div><button class="btn primary" type="button" data-act="resume">Reprendre</button></div>` : ''}
 <div class="ws-section-head"><h2 class="ws-title">Enregistrées dans votre espace</h2><span id="homeCount" hidden></span></div><div class="ws-grid ws-docs" id="homeList"><p class="hint">Chargement…</p></div>`;
    app.onclick = e => {
      const b = e.target.closest('button[data-act]'); if (!b) return; const act = b.dataset.act;
      if (act === 'resume') { mode = 'edit'; view(); }
      if (act === 'new-letter') { ctx.setL(blankLetter('intermediaire')); mode = 'edit'; view(); }
      if (act === 'new-stage') { ctx.setL(freshLetter(ctx.getR(), {}, 'stage')); mode = 'edit'; view(); }
      if (act === 'examples') { mode = 'examples'; view(); }
      if (act === 'open') { const id = b.closest('[data-id]')?.dataset.id; if (id) ctx.open(id).then(ok => { if (ok) { mode = 'edit'; view(); } }); }
      window.scrollTo(0, 0);
    };
    ctx.list().then(res => {
      if (gen !== homeGen || mode !== 'home') return; const box = app.querySelector('#homeList'); if (!box) return;
      if (res.error) { box.innerHTML = '<p class="note">Impossible de charger vos lettres. Vérifiez votre connexion.</p>'; return; }
      box.innerHTML = res.rows.length ? XMS_VIEWS.docCards(res.rows, 'letter', res.thumbs) + XMS_VIEWS.newTile('new-letter', 'Nouvelle lettre') : XMS_VIEWS.emptyDocs('letter');
      const cnt = app.querySelector('#homeCount'); if (cnt && res.rows.length) { cnt.textContent = res.rows.length; cnt.hidden = false; }
      requestAnimationFrame(() => box.querySelectorAll('.ws-thumb').forEach(f => { const p = f.querySelector('.page'); if (p) p.style.transform = `scale(${f.clientWidth / p.offsetWidth})`; }));
    });
  }

  function view() {
    app.onclick = null;
    if (mode === 'home') return viewHome();
    const CV = ctx.getR();
    let L = ctx.getL();
    if (mode === 'examples' && window.XMS_EXAMPLES) {
      app.innerHTML = XMS_LAYOUT.subTabs('espace-lettres') + XMS_EXAMPLES.galleryPage('letter', L?.level || R?.level);
      XMS_EXAMPLES.bind(app, 'letter', ctx, () => { mode = ctx.getL() ? 'edit' : 'home'; view(); });
      return;
    }
    if (!L) { L = freshLetter(CV, pendingTarget || {}); pendingTarget = null; ctx.setL(L); }
    if (L.fromCv === undefined) L.fromCv = !L.sender; // brouillon d’avant la refonte : construit à partir du CV
    const R = L.fromCv ? CV : null; // le CV ne sert qu’aux lettres construites à partir de lui
    const legacy = "Votre recherche d\u0027un(e) ce poste correspond pleinement à mon parcours et à mes ambitions, et c\u0027est avec intérêt que je souhaite rejoindre votre entreprise."; // ancien texte exact, à reconnaître tel quel
    const li = (L.paragraphs || []).indexOf(legacy);
    if (li >= 0) L.paragraphs[li] = `Le poste de ${(L.target.jobTitle || '').trim() || R?.targetJob?.title || '…'} au sein de ${(L.target.company || '').trim() || 'votre entreprise'} correspond pleinement à mon parcours et à mes ambitions. C’est avec intérêt que je souhaite rejoindre votre équipe.`;
    const level = LETTERS[L.level] ? L.level : 'intermediaire';
    const kind = isStage(L) ? 'stage' : 'emploi';
    const tpls = tplsFor(kind, level);
    const s = L.sender || {};
    const senderFields = R ? '' : `<p class="hint">Vos coordonnées <span>(reprises automatiquement si vous avez un CV)</span></p><div class="two">${[['firstName', 'Prénom', 'given-name'], ['lastName', 'Nom', 'family-name'], ['city', 'Ville', 'address-level2'], ['phone', 'Téléphone', 'tel'], ['email', 'E-mail', 'email']].map(([k, label, ac]) => `<div><label for="ls-${k}">${label}</label><input id="ls-${k}" type="text" data-sender="${k}" autocomplete="${ac}" value="${esc(s[k] || '')}"></div>`).join('')}</div>`;
    app.innerHTML = `${XMS_LAYOUT.subTabs('espace-lettres')}<div class="studio"><div>
 <div class="row cv-meta"><span>${kind === 'stage' ? 'Lettre de stage' : 'Lettre de motivation · ' + esc(LEVELS[level].name)}</span><button class="btn link" type="button" id="lex">Partir d’un exemple</button></div>
 <h1 class="cv-h">${kind === 'stage' ? 'Votre lettre de demande de stage' : 'Votre lettre de motivation'}</h1>
 <form class="card" id="lf" novalidate>
<label>Type de lettre</label><div class="chips" role="group" aria-label="Type de lettre">${[['emploi', 'Emploi'], ['stage', 'Stage']].map(([k, t]) => `<button class="chip ${k === kind ? 'on' : ''}" data-kind="${k}" aria-pressed="${k === kind}">${t}</button>`).join('')}</div>
 ${senderFields}
 <div class="two"><div><label for="lj">${kind === 'stage' ? 'Poste ou métier du stage' : 'Poste visé'}</label><input id="lj" type="text" value="${esc(L.target.jobTitle)}"></div><div><label for="lc">Entreprise <span class="hint">(facultatif)</span></label><input id="lc" type="text" value="${esc(L.target.company)}"></div></div>
 ${kind === 'stage' ? `<label for="lp">Période du stage <span class="hint">(facultatif, par exemple « du 6 janvier au 28 février 2027 »)</span></label><input id="lp" type="text" maxlength="80" value="${esc(L.target.period || '')}">` : ''}
 <label for="la">Texte de l’annonce <span class="hint">(facultatif, pour vous aider à adapter la lettre)</span></label><textarea id="la" style="min-height:70px">${esc(L.target.adText || '')}</textarea>
 <button class="btn ghost" type="button" id="ladapt">Adapter ma lettre à l’annonce avec l’IA</button><span class="badge-hiring">Plus</span><div id="ladaptMsg" aria-live="polite"></div>
 <label>Modèle de lettre</label><div class="chips">${tpls.map(t => `<button class="chip ${t.id === L.templateId ? 'on' : ''}" data-lt="${t.id}" aria-pressed="${t.id === L.templateId}">${esc(t.name)}</button>`).join('')}</div>
 <button class="btn ghost" id="regen" style="margin-top:12px" ${CV ? '' : 'disabled title="Créez d’abord votre CV"'}>Remplir avec mon CV</button>
 <h2 class="ws-title">Vos paragraphes <span class="hint">modifiez-les librement</span></h2>
 ${L.paragraphs.map((p, i) => `<label class="sr" for="p${i}">Paragraphe ${i + 1}</label><textarea id="p${i}" data-p="${i}" style="margin-bottom:10px">${esc(p)}</textarea>`).join('')}
 <button class="btn ghost" id="addp">+ Ajouter un paragraphe</button>
 </form>
 <div class="row" style="margin-top:14px"><button class="btn primary" id="ldl">Télécharger en PDF</button><button class="btn ghost" id="saveL">Enregistrer</button></div><p id="saveLMsg" aria-live="polite"></p>
 <p class="hint">Dans la fenêtre d’impression, choisissez « Enregistrer au format PDF ».</p></div>
 <div class="previewwrap"><p class="hint cv-cap">Aperçu de la lettre</p><div class="pv"><div class="pvin" id="lpv"></div></div></div></div>`;
    const pv = () => { $('#lpv').innerHTML = letterHtml(L, R); scale(); ctx.setL(L); };
    pv();
    const target = () => ({ jobTitle: $('#lj').value, company: $('#lc').value, adText: $('#la').value, ...(kind === 'stage' ? { period: $('#lp').value } : {}) });
    const f = $('#lf'); f.onsubmit = e => e.preventDefault();
    f.addEventListener('input', e => {
      const el = e.target;
      if (el.dataset.p !== undefined) L.paragraphs[+el.dataset.p] = el.value;
      else if (el.dataset.sender) { L.sender = { ...(L.sender || {}), [el.dataset.sender]: el.value }; }
      else L.target = target();
      pv();
    });
    f.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return; e.preventDefault();
      if (b.dataset.kind && b.dataset.kind !== kind) {
        const k = b.dataset.kind, tid = tplsFor(k, level)[0].id, tg = { ...target() };
        if (k === 'stage') tg.period = tg.period || ''; else delete tg.period;
        if (R) L = { ...buildLetter(R, tg, tid, k), fromCv: true, remoteId: L.remoteId, title: L.title };
        else { L = { ...L, target: tg, templateId: tid }; if (k === 'stage') L.kind = 'stage'; else delete L.kind; }
        ctx.setL(L); view();
      }
      if (b.dataset.lt) { if (R) L = { ...buildLetter(R, target(), b.dataset.lt, kind), fromCv: true, remoteId: L.remoteId }; else L.templateId = b.dataset.lt; ctx.setL(L); view(); }
      if (b.id === 'regen' && CV) { L = { ...buildLetter(CV, target(), L.templateId, kind), fromCv: true, remoteId: L.remoteId }; ctx.setL(L); view(); }
      if (b.id === 'addp') { L.paragraphs.push(''); ctx.setL(L); view(); }
      if (b.id === 'ladapt') adapt(b);
    });
    async function adapt(b) {
      const m = $('#ladaptMsg'), ad = $('#la').value.trim(), text = L.paragraphs.filter(Boolean).join('\n\n');
      if (ad.length < 30) { m.innerHTML = '<div class="note">Collez d’abord le texte de l’annonce ci-dessus.</div>'; return; }
      if (text.length < 8) { m.innerHTML = '<div class="note">Écrivez ou remplissez d’abord votre lettre.</div>'; return; }
      const { sb } = ctx.session(); if (!sb || !window.XMS_PRO) { m.innerHTML = '<div class="note">Connectez-vous pour utiliser cet outil.</div>'; return; }
      b.disabled = true; m.innerHTML = '<p class="hint">Adaptation en cours…</p>';
      try {
        const getToken = async () => (await sb.auth.getSession()).data?.session?.access_token || null;
        const r = await XMS_PRO.postAssist(getToken, { mode: 'letter', text, ad });
        const paras = r.text.split(/\n\s*\n/).map(x => x.trim()).filter(Boolean);
        if (paras.length) { L.paragraphs = paras; ctx.setL(L); view(); $('#ladaptMsg').innerHTML = `<div class="okmsg">Lettre adaptée : relisez-la et corrigez-la si besoin.${r.remaining != null ? ` Aides IA restantes : ${r.remaining}.` : ''}</div>`; return; }
        m.innerHTML = '<div class="note">Aucune proposition reçue. Réessayez.</div>';
      } catch (e) { m.innerHTML = `<div class="note">${e.html || esc(e.message)}</div>`; } finally { b.disabled = false; }
    }
    $('#lex').onclick = () => { mode = 'examples'; view(); window.scrollTo(0, 0); };
    $('#ldl').onclick = () => ctx.print(letterHtml(L, R));
    $('#saveL').onclick = async () => {
      const m = $('#saveLMsg'); m.textContent = 'Enregistrement…';
      const ok = await ctx.save();
      m.innerHTML = ok ? '<span class="okmsg">Lettre enregistrée dans votre espace de travail.</span>' : '<span class="note">Échec de l’enregistrement. Réessayez.</span>';
    };
  }

  function mount(c) { ctx = c; app = c.app; mode = pending || 'home'; pending = null; view(); window.scrollTo(0, 0); }
  const setMode = m => { pending = m; };
  // Nouvelle lettre, à partir du CV s’il existe, éventuellement pour un poste et une entreprise donnés.
  function freshLetter(CV, target = {}, kind = 'emploi') {
    const jobTitle = (target.jobTitle || '').trim(), company = (target.company || '').trim(), extra = kind === 'stage' ? { period: '' } : {};
    if (CV) return { ...buildLetter(CV, { jobTitle: jobTitle || CV.targetJob.title, company, adText: '', ...extra }, tplsFor(kind, CV.level)[0].id, kind), fromCv: true };
    const l = blankLetter('intermediaire', kind); l.target = { ...l.target, jobTitle, company }; return l;
  }
  const startFor = target => { pendingTarget = target || {}; pending = 'edit'; };

  window.XMS_LETTER = Object.freeze({ buildLetter, stageExperience, letterHtml, keyExperience, joinQualities, mount, setMode, scale, blankLetter, freshLetter, startFor });
})();
