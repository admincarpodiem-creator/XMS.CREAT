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

  async function mountAnalysis(app, { listResumes, getToken }) {
    app.innerHTML = '<section class="card" style="max-width:820px"><div class="eyebrow">Offre Pro</div><h1>Analyse de votre CV face à une offre</h1><p class="hint">Chargement de vos CV…</p></section>';
    const { rows = [] } = await listResumes();
    const options = rows.map(r => `<option value="${esc(r.id)}">${esc(r.title || 'Mon CV')}</option>`).join('');
    app.innerHTML = `<section class="card" style="max-width:820px"><div class="eyebrow">Offre Pro</div><h1>Analyse de votre CV face à une offre</h1>
<p>Collez une annonce : l’IA compare votre CV aux attentes et vous dit quoi renforcer.</p>
${rows.length ? `<label for="anCv">CV à analyser</label><select id="anCv">${options}</select>` : '<div class="note">Enregistrez d’abord un CV dans votre espace. <a href="#espace-cv">Créer mon CV</a></div>'}
<label for="anAd">Texte de l’annonce</label><textarea id="anAd" style="min-height:160px" placeholder="Collez ici l’annonce complète…"></textarea>
<button class="btn primary" type="button" id="anGo"${rows.length ? '' : ' disabled'}>Analyser mon CV</button><div id="anOut" aria-live="polite"></div></section>`;
    const go = app.querySelector('#anGo');
    go.onclick = async () => {
      const out = app.querySelector('#anOut'), ad = app.querySelector('#anAd').value.trim();
      const cv = rows.find(r => r.id === app.querySelector('#anCv').value);
      if (ad.length < 30) { out.innerHTML = '<div class="note">Collez le texte de l’annonce (au moins quelques lignes).</div>'; return; }
      go.disabled = true; out.innerHTML = '<p class="hint">Analyse en cours…</p>';
      try {
        const r = await postAssist(getToken, { mode: 'analysis', text: resumeText(cv.content), ad });
        out.innerHTML = analysisHtml(r.analysis) + (r.remaining != null ? `<p class="hint">Aides IA restantes : ${r.remaining}.</p>` : '');
      } catch (e) { out.innerHTML = `<div class="note">${e.html || esc(e.message)}</div>`; } finally { go.disabled = false; }
    };
  }

  function rowHtml(a) {
    return `<tr data-id="${esc(a.id)}"><td><strong>${esc(a.company)}</strong>${a.job_title ? `<br><span class="hint">${esc(a.job_title)}</span>` : ''}</td>
<td><select data-field="status" aria-label="Statut">${STATUSES.map(([id, l]) => `<option value="${id}"${id === a.status ? ' selected' : ''}>${l}</option>`).join('')}</select></td>
<td>${esc(dateFr(a.applied_on))}</td><td><input type="date" data-field="follow_up_on" value="${esc(a.follow_up_on || '')}" aria-label="Date de relance"></td>
<td><button class="btn link" type="button" data-del>Supprimer</button></td></tr>`;
  }

  async function mountApplications(app, { sb, isPro }) {
    const pro = await isPro();
    const { data = [], error } = await sb.from('applications').select('*').order('created_at', { ascending: false });
    const today = new Date().toISOString().slice(0, 10);
    const due = (data || []).filter(a => a.follow_up_on && a.follow_up_on <= today && !['refus', 'acceptee'].includes(a.status));
    app.innerHTML = `<section class="card" style="max-width:980px"><div class="eyebrow">Offre Pro</div><h1>Suivi de mes candidatures</h1>
${pro ? '' : `<div class="note">${XMS_OFFERS.upgradeNote('applications')}</div>`}
${due.length ? `<div class="okmsg">${due.length} relance${due.length > 1 ? 's' : ''} à faire aujourd’hui.</div>` : ''}
${pro ? `<form id="apForm" class="ap-form"><div><label for="apCo">Entreprise</label><input id="apCo" required maxlength="200"></div><div><label for="apJob">Poste</label><input id="apJob" maxlength="200"></div><div><label for="apDate">Envoyée le</label><input id="apDate" type="date" value="${today}"></div><button class="btn primary" type="submit">Ajouter</button></form>` : ''}
${error ? '<div class="note">Impossible de charger vos candidatures.</div>' : (data || []).length ? `<table class="ap-table"><thead><tr><th>Entreprise</th><th>Statut</th><th>Envoyée le</th><th>Relance</th><th></th></tr></thead><tbody>${data.map(rowHtml).join('')}</tbody></table>` : '<p class="hint">Aucune candidature pour l’instant. Ajoutez-en depuis ce formulaire ou depuis la page Entreprises.</p>'}
<div id="apMsg" aria-live="polite"></div></section>`;
    const msg = t => { app.querySelector('#apMsg').innerHTML = `<div class="note">${t}</div>`; };
    const reload = () => mountApplications(app, { sb, isPro });
    const form = app.querySelector('#apForm');
    if (form) form.onsubmit = async e => {
      e.preventDefault();
      const { error: err } = await sb.from('applications').insert({ company: app.querySelector('#apCo').value.trim(), job_title: app.querySelector('#apJob').value.trim() || null, applied_on: app.querySelector('#apDate').value || null, status: app.querySelector('#apDate').value ? 'envoyee' : 'a_envoyer' });
      if (err) return msg('Ajout impossible. Vérifiez que votre pass Pro est actif.');
      reload();
    };
    app.querySelectorAll('tr[data-id]').forEach(tr => {
      const id = tr.dataset.id;
      tr.querySelectorAll('[data-field]').forEach(el => { el.onchange = async () => { const { error: err } = await sb.from('applications').update({ [el.dataset.field]: el.value || null }).eq('id', id); if (err) msg('Modification impossible. Vérifiez que votre pass Pro est actif.'); }; });
      tr.querySelector('[data-del]').onclick = async () => { const { error: err } = await sb.from('applications').delete().eq('id', id); if (err) return msg('Suppression impossible.'); reload(); };
    });
  }

  /** Depuis la page Entreprises. */
  async function addFromCompany(sb, { company, jobTitle }) {
    const { error } = await sb.from('applications').insert({ company: String(company).slice(0, 200), job_title: jobTitle ? String(jobTitle).slice(0, 200) : null, status: 'a_envoyer' });
    return !error;
  }

  window.XMS_PRO = Object.freeze({ resumeText, analysisHtml, postAssist, mountAnalysis, mountApplications, addFromCompany, STATUSES, statusLabel });
})();
