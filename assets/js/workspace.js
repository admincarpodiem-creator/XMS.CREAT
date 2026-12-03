/* Espace de travail : vue d'ensemble des CV et des lettres. */
(() => {
  window.XMS_VIEWS = window.XMS_VIEWS || {};
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const date = s => new Date(s).toLocaleDateString('fr-FR');

  const doc = (row, kind, thumb, full = true) => `<article class="ws-doc" data-id="${esc(row.id)}" data-kind="${kind}">
  <button class="ws-thumb" data-act="open" aria-label="Ouvrir ${esc(row.title)}">${thumb ? `<div class="ws-scale">${thumb}</div>` : '<div class="thumb-blank"></div>'}</button>
  <div class="ws-meta"><strong data-title>${esc(row.title)}</strong><span>Modifié le ${date(row.updated_at)}</span></div>
  <div class="doc-actions"><button class="btn ghost" data-act="open">Ouvrir</button>${full ? '<button class="btn ghost" data-act="dup">Dupliquer</button><button class="btn ghost" data-act="ren">Renommer</button><button class="btn ghost" data-act="del">Supprimer</button>' : ''}</div>
</article>`;
  const tile = (act, label) => `<button class="ws-new" data-act="${act}"><span aria-hidden="true">+</span>${label}</button>`;

  /* Grille de documents d’un seul type, pour les onglets CV et Lettres (ouverture seulement). */
  window.XMS_VIEWS.docCards = (rows, kind, thumbs) => rows.map(r => doc(r, kind, thumbs[r.id], false)).join('');
  window.XMS_VIEWS.workspace = ({ name, resumes, letters, thumbs }) => {
    const empty = !resumes.length && !letters.length;
    const head = `<div class="ws-head"><div><h1>${name ? 'Bonjour ' + esc(name) : 'Bonjour'}</h1><p>Vos CV et lettres de motivation.</p></div><div class="row"><button class="btn ghost" data-act="new-letter">Nouvelle lettre</button><button class="btn primary" data-act="new-cv">Nouveau CV</button></div></div>`;
    if (empty) return `<div class="wrap">${XMS_LAYOUT.subTabs('espace')}${head}<div class="ws-empty"><p>Votre espace est prêt. Commencez par votre CV.</p></div></div>`;
    return `<div class="wrap">${XMS_LAYOUT.subTabs('espace')}${head}
<h2 class="ws-title">CV</h2><div class="ws-grid">${resumes.map(r => doc(r, 'cv', thumbs[r.id])).join('')}${tile('new-cv', 'Nouveau CV')}</div>
<h2 class="ws-title">Lettres de motivation</h2><div class="ws-grid">${letters.map(l => doc(l, 'letter', thumbs[l.id])).join('')}${tile('new-letter', 'Nouvelle lettre')}</div></div>`;
  };
})();
