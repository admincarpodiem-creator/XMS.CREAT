/* Fonctions Pro : analyse du CV face à une offre, suivi des candidatures. */
(() => {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const STATUSES = [['a_envoyer', 'À envoyer'], ['envoyee', 'Envoyée'], ['relance', 'Relancée'], ['entretien', 'Entretien'], ['refus', 'Refus'], ['acceptee', 'Acceptée']];
  const statusLabel = id => (STATUSES.find(s => s[0] === id) || STATUSES[0])[1];
  const dateFr = d => d ? new Date(d + 'T12:00:00').toLocaleDateString('fr-FR') : '';

  /** CV en texte simple, pour l’analyse. */
  function resumeText(c) {
    if (!c) return '';
    const lines = [];
    if (c.targetJob?.title) lines.push('Poste visé : ' + c.targetJob.title);
    if (c.summary) lines.push(c.summary);
    for (const x of c.experiences || []) lines.push(`${x.title || ''} — ${x.employer || ''}${(x.missions || []).length ? ' : ' + x.missions.join(' ; ') : ''}`);
    if ((c.achievements || []).length) lines.push('Réalisations : ' + c.achievements.join(' ; '));
    for (const e of c.education || []) lines.push(`Formation : ${e.title || ''} ${e.school ? '(' + e.school + ')' : ''} ${e.year || ''}`.trim());
    if ((c.skills || []).length) lines.push('Compétences : ' + c.skills.join(', '));
    if ((c.qualities || []).length) lines.push('Qualités : ' + c.qualities.join(', '));
    if ((c.languages || []).length) lines.push('Langues : ' + c.languages.map(l => `${l.name} ${l.level || ''}`.trim()).join(', '));
    return lines.filter(Boolean).join('\n').slice(0, 8000);
  }

  function analysisHtml(a) {
    const tone = a.score >= 70 ? 'bon' : a.score >= 45 ? 'moyen' : 'faible';
    const list = (title, items) => items.length ? `<h3>${title}</h3><ul>${items.map(i => `<li>${esc(i)}</li>`).join('')}</ul>` : '';
    return `<div class="analysis"><div class="score score-${tone}"><strong>${a.score}</strong><span>/100</span></div>
${list('Points présents dans votre CV', a.presents)}${list('À ajouter si c’est vrai pour vous', a.manquants)}${list('Conseils', a.conseils)}
<p class="hint">Proposition de l’IA, à relire : n’ajoutez à votre CV que ce qui est exact.</p></div>`;
  }

  async function postAssist(getToken, body) {
    const token = await getToken();
    if (!token) throw Object.assign(new Error('Votre session a expiré. Reconnectez-vous.'), { html: 'Votre session a expiré. Reconnectez-vous.' });
    const r = await fetch('/api/assist', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token }, body: JSON.stringify(body) });
    const out = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(out.error || 'Erreur'), { html: XMS_OFFERS.assistError(out) });
    return out;
  }

  /** Intitulé lisible d’une annonce : sa première ligne utile, coupée proprement. */
  function adTitle(ad) {
    const line = String(ad || '').split(/\r?\n/).map(l => l.replace(/\s+/g, ' ').trim()).find(l => l.length > 2) || 'Annonce';
    if (line.length <= 90) return line;
    const cut = line.slice(0, 90); const sp = cut.lastIndexOf(' ');
    return (sp > 50 ? cut.slice(0, sp) : cut) + '…';
  }
  const dateTimeFr = iso => new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  const tone = score => score >= 70 ? 'bon' : score >= 45 ? 'moyen' : 'faible';

  function savedAnalysesHtml(rows) {
    if (!rows.length) return '<p class="hint">Vos analyses seront enregistrées ici pour que vous puissiez les revoir avant un entretien.</p>';
    return `<div class="an-list">${rows.map(r => `<details class="an-item" data-id="${esc(r.id)}"><summary><span class="an-score score-${tone(r.score)}">${esc(r.score)}</span><span class="an-title"><strong>${esc(r.title)}</strong><span class="hint">${esc(dateTimeFr(r.created_at))}${r.resume_title ? ' · ' + esc(r.resume_title) : ''}</span></span></summary>
<div class="an-body">${analysisHtml(r.result || { score: r.score, presents: [], manquants: [], conseils: [] })}<div class="row"><button class="btn" type="button" data-reuse>Réutiliser cette annonce</button><button class="btn link" type="button" data-del-an>Supprimer</button></div></div></details>`).join('')}</div>`;
  }

  async function mountAnalysis(app, { listResumes, getToken, sb, isPro }) {
    app.innerHTML = '<section class="card" style="max-width:820px"><div class="eyebrow">Offre Pro</div><h1>Analyse de votre CV face à une offre</h1><p class="hint">Chargement de vos CV…</p></section>';
    const [{ rows = [] }, pro] = await Promise.all([listResumes(), isPro ? isPro().catch(() => false) : true]);
    const options = rows.map(r => `<option value="${esc(r.id)}">${esc(r.title || 'Mon CV')}</option>`).join('');
    app.innerHTML = `<section class="card" style="max-width:820px"><div class="eyebrow">Offre Pro</div><h1>Analyse de votre CV face à une offre</h1>
<p>Collez une annonce : l’IA compare votre CV aux attentes et vous dit quoi renforcer.</p>
${pro ? '' : `<div class="note">${XMS_OFFERS.upgradeNote('analysis')}</div>`}
${rows.length ? `<label for="anCv">CV à analyser</label><select id="anCv">${options}</select>` : '<div class="note">Enregistrez d’abord un CV dans votre espace. <a href="#espace-cv">Créer mon CV</a></div>'}
<label for="anAd">Texte de l’annonce</label><textarea id="anAd" style="min-height:160px" placeholder="Collez ici l’annonce complète…"></textarea>
<button class="btn primary" type="button" id="anGo"${rows.length && pro ? '' : ' disabled'}>Analyser mon CV</button><div id="anOut" aria-live="polite"></div>
<h2 class="an-h">Mes analyses</h2><div id="anSaved"><p class="hint">Chargement…</p></div></section>`;
    let saved = [];
    const drawSaved = async () => {
      const box = app.querySelector('#anSaved');
      if (!sb) { box.innerHTML = ''; return; }
      const { data, error } = await sb.from('offer_analyses').select('*').order('created_at', { ascending: false });
      saved = error ? [] : (data || []);
      box.innerHTML = error ? '<div class="note">Impossible de charger vos analyses.</div>' : savedAnalysesHtml(saved);
    };
    drawSaved();
    app.querySelector('#anSaved').onclick = async e => {
      const item = e.target.closest('.an-item'); if (!item) return;
      const row = saved.find(r => r.id === item.dataset.id); if (!row) return;
      if (e.target.closest('[data-reuse]')) { const t = app.querySelector('#anAd'); t.value = row.ad; t.focus(); t.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
      const del = e.target.closest('[data-del-an]'); if (!del) return;
      if (!del.dataset.armed) { del.dataset.armed = '1'; del.textContent = 'Confirmer la suppression'; del.classList.add('danger'); setTimeout(() => { if (del.isConnected) { delete del.dataset.armed; del.textContent = 'Supprimer'; del.classList.remove('danger'); } }, 5000); return; }
      const { error } = await sb.from('offer_analyses').delete().eq('id', row.id);
      if (error) { del.textContent = 'Suppression impossible'; return; }
      drawSaved();
    };
    const go = app.querySelector('#anGo');
    go.onclick = async () => {
      const out = app.querySelector('#anOut'), ad = app.querySelector('#anAd').value.trim();
      const cv = rows.find(r => r.id === app.querySelector('#anCv').value);
      if (ad.length < 30) { out.innerHTML = '<div class="note">Collez le texte de l’annonce (au moins quelques lignes).</div>'; return; }
      go.disabled = true; out.innerHTML = '<p class="hint">Analyse en cours…</p>';
      try {
        const r = await postAssist(getToken, { mode: 'analysis', text: resumeText(cv.content), ad });
        out.innerHTML = analysisHtml(r.analysis) + (r.remaining != null ? `<p class="hint">Aides IA restantes : ${r.remaining}.</p>` : '');
        if (sb) {
          const { error } = await sb.from('offer_analyses').insert({ resume_title: (cv.title || 'Mon CV').slice(0, 200), title: adTitle(ad), ad: ad.slice(0, 8000), score: r.analysis.score, result: r.analysis });
          out.insertAdjacentHTML('beforeend', error ? '<p class="hint">Cette analyse n’a pas pu être enregistrée.</p>' : '<p class="hint">Analyse enregistrée dans « Mes analyses ».</p>');
          if (!error) drawSaved();
        }
      } catch (e) { out.innerHTML = `<div class="note">${e.html || esc(e.message)}</div>`; } finally { go.disabled = false; }
    };
  }

  /** Lien d’annonce : ajoute https:// si besoin, refuse le reste. */
  function normalizeUrl(v) {
    const t = String(v || '').trim();
    if (!t) return null;
    const u = /^https?:\/\//i.test(t) ? t : 'https://' + t;
    try { const x = new URL(u); return /^https?:$/.test(x.protocol) && x.hostname.includes('.') ? u.slice(0, 500) : undefined; } catch (e) { return undefined; }
  }
  const isDue = (a, today) => !!(a.follow_up_on && a.follow_up_on <= today && !['refus', 'acceptee'].includes(a.status));

  function rowHtml(a, today = new Date().toISOString().slice(0, 10), { ro = false } = {}) {
    const dis = ro ? ' disabled' : '';
    const due = isDue(a, today);
    const filled = [a.job_url, a.contact, a.notes].filter(Boolean).length;
    const link = a.job_url ? ` <a href="${esc(a.job_url)}" target="_blank" rel="noopener noreferrer" class="ap-link">Annonce <span aria-hidden="true">↗</span></a>` : '';
    return `<tr data-id="${esc(a.id)}"${due ? ' class="ap-due"' : ''}><td><strong>${esc(a.company)}</strong>${a.job_title ? `<br><span class="hint">${esc(a.job_title)}</span>` : ''}${link}</td>
<td><select data-field="status" aria-label="Statut"${dis}>${STATUSES.map(([id, l]) => `<option value="${id}"${id === a.status ? ' selected' : ''}>${l}</option>`).join('')}</select></td>
<td>${esc(dateFr(a.applied_on))}</td><td><input type="date" data-field="follow_up_on" value="${esc(a.follow_up_on || '')}" aria-label="Date de relance"${dis}>${due ? '<br><span class="ap-due-tag">À relancer</span>' : ''}</td>
<td class="ap-actions"><button class="btn link" type="button" data-more aria-expanded="false">Détails${filled ? ` (${filled})` : ''}</button><button class="btn link" type="button" data-letter>Lettre</button><button class="btn link" type="button" data-del>Supprimer</button></td></tr>
<tr class="ap-details" data-for="${esc(a.id)}" hidden><td colspan="5"><div class="ap-details-grid">
<div><label for="apUrl-${esc(a.id)}">Lien de l’annonce</label><input id="apUrl-${esc(a.id)}" data-field="job_url" type="url" maxlength="500"${dis} value="${esc(a.job_url || '')}" placeholder="https://…"></div>
<div><label for="apCt-${esc(a.id)}">Contact</label><input id="apCt-${esc(a.id)}" data-field="contact" maxlength="300"${dis} value="${esc(a.contact || '')}" placeholder="Nom, e-mail ou téléphone du recruteur"></div>
<div class="ap-notes"><label for="apNt-${esc(a.id)}">Notes</label><textarea id="apNt-${esc(a.id)}" data-field="notes" maxlength="4000"${dis} placeholder="Questions posées en entretien, personne rencontrée, prochaine étape…">${esc(a.notes || '')}</textarea></div>
</div><p class="hint" data-saved aria-live="polite"></p></td></tr>`;
  }

  async function mountApplications(app, { sb, isPro, startLetter }) {
    const pro = await isPro();
    const { data = [], error } = await sb.from('applications').select('*').order('created_at', { ascending: false });
    const today = new Date().toISOString().slice(0, 10);
    const due = (data || []).filter(a => isDue(a, today));
    const counts = STATUSES.map(([id, l]) => [l, (data || []).filter(a => a.status === id).length]).filter(([, n]) => n);
    app.innerHTML = `<section class="card" style="max-width:980px"><div class="eyebrow">Offre Pro</div><h1>Suivi de mes candidatures</h1>
${pro ? '' : `<div class="note">${XMS_OFFERS.upgradeNote('applications')}</div>`}
${due.length ? `<div class="okmsg">${due.length} relance${due.length > 1 ? 's' : ''} à faire : ${due.map(a => esc(a.company)).join(', ')}.</div>` : ''}
${counts.length ? `<p class="ap-summary">${counts.map(([l, n]) => `<span>${esc(l)} : <strong>${n}</strong></span>`).join('')}</p>` : ''}
${pro ? `<form id="apForm" class="ap-form"><div><label for="apCo">Entreprise</label><input id="apCo" required maxlength="200"></div><div><label for="apJob">Poste</label><input id="apJob" maxlength="200"></div><div><label for="apDate">Envoyée le</label><input id="apDate" type="date" value="${today}"></div><button class="btn primary" type="submit">Ajouter</button></form>` : ''}
${error ? '<div class="note">Impossible de charger vos candidatures.</div>' : (data || []).length ? `<table class="ap-table"><thead><tr><th>Entreprise</th><th>Statut</th><th>Envoyée le</th><th>Relance</th><th></th></tr></thead><tbody>${data.map(a => rowHtml(a, today, { ro: !pro })).join('')}</tbody></table>` : '<p class="hint">Aucune candidature pour l’instant. Ajoutez-en depuis ce formulaire ou depuis la page Entreprises.</p>'}
<div id="apMsg" aria-live="polite"></div></section>`;
    const msg = t => { app.querySelector('#apMsg').innerHTML = `<div class="note">${t}</div>`; };
    const reload = () => mountApplications(app, { sb, isPro, startLetter });
    const form = app.querySelector('#apForm');
    if (form) form.onsubmit = async e => {
      e.preventDefault();
      const { error: err } = await sb.from('applications').insert({ company: app.querySelector('#apCo').value.trim(), job_title: app.querySelector('#apJob').value.trim() || null, applied_on: app.querySelector('#apDate').value || null, status: app.querySelector('#apDate').value ? 'envoyee' : 'a_envoyer' });
      if (err) return msg('Ajout impossible. Vérifiez que votre pass Pro est actif.');
      reload();
    };
    app.querySelectorAll('tr[data-id]').forEach(tr => {
      const id = tr.dataset.id, a = data.find(x => x.id === id);
      const details = app.querySelector(`tr.ap-details[data-for="${CSS.escape(id)}"]`);
      const saved = details.querySelector('[data-saved]');
      [...tr.querySelectorAll('[data-field]'), ...details.querySelectorAll('[data-field]')].forEach(el => {
        el.onchange = async () => {
          let value = el.value.trim() || null;
          if (el.dataset.field === 'job_url') { value = normalizeUrl(el.value); if (value === undefined) { saved.textContent = 'Ce lien ne semble pas valide.'; return; } if (value) el.value = value; }
          const { error: err } = await sb.from('applications').update({ [el.dataset.field]: value }).eq('id', id);
          if (err) return msg('Modification impossible. Vérifiez que votre pass Pro est actif.');
          if (details.contains(el)) saved.textContent = 'Enregistré.';
          if (el.dataset.field === 'status' || el.dataset.field === 'follow_up_on' || el.dataset.field === 'job_url') reload();
        };
      });
      const more = tr.querySelector('[data-more]');
      more.onclick = () => { details.hidden = !details.hidden; more.setAttribute('aria-expanded', String(!details.hidden)); if (!details.hidden) details.querySelector('input').focus(); };
      tr.querySelector('[data-letter]').onclick = () => startLetter && startLetter(a.company, a.job_title);
      const del = tr.querySelector('[data-del]');
      let timer;
      del.onclick = async () => {
        if (!del.dataset.armed) { del.dataset.armed = '1'; del.textContent = 'Confirmer la suppression'; del.classList.add('danger'); timer = setTimeout(() => { delete del.dataset.armed; del.textContent = 'Supprimer'; del.classList.remove('danger'); }, 5000); return; }
        clearTimeout(timer);
        const { error: err } = await sb.from('applications').delete().eq('id', id);
        if (err) return msg('Suppression impossible.');
        reload();
      };
    });
  }

  /** Depuis la page Entreprises. */
  async function addFromCompany(sb, { company, jobTitle }) {
    const { error } = await sb.from('applications').insert({ company: String(company).slice(0, 200), job_title: jobTitle ? String(jobTitle).slice(0, 200) : null, status: 'a_envoyer' });
    return !error;
  }

  window.XMS_PRO = Object.freeze({ resumeText, analysisHtml, adTitle, savedAnalysesHtml, postAssist, mountAnalysis, mountApplications, addFromCompany, STATUSES, statusLabel, rowHtml, normalizeUrl, isDue });
})();
