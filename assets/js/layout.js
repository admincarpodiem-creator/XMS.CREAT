/* En-tête du site et onglets de l'espace de travail. */
(() => {
  const link = (href, label, active, cls = '') =>
    `<a href="${href}"${cls ? ` class="${cls}"` : ''}${active ? ' aria-current="page"' : ''}>${label}</a>`;

  function header({ loggedIn, current, isAdmin = false }) {
    const logo = `<a class="logo" href="${loggedIn ? '#espace' : '#accueil'}" aria-label="XMS.CREAT, accueil"><img src="/assets/img/xms-creat-logo.svg" alt="" width="164" height="32"></a>`;
    if (!loggedIn) {
      return `${logo}<div class="top-actions"><a class="btn ghost" href="/guides/">Conseils</a>${link('#entretien', 'Entretien', current === 'entretien', 'btn ghost top-iv')}${link('#bilan', 'Bilan métier', current === 'bilan', 'btn ghost')}${link('#offres', 'Offres', current === 'offres', 'btn ghost')}${link('#connexion', 'Se connecter', current === 'connexion', 'btn ghost')}${link('#inscription', 'Créer un compte', current === 'inscription', 'btn primary')}</div>`;
    }
    const inSpace = String(current || '').startsWith('espace');
    return `${logo}<nav class="main" aria-label="Navigation principale">${link('#espace', 'Espace de travail', inSpace)}${link('#bilan', 'Bilan métier', current === 'bilan')}${link('#entreprises', 'Entreprises', current === 'entreprises')}${link('#candidatures', 'Candidatures', current === 'candidatures')}${link('#entretien', 'Entretien', current === 'entretien')}${link('#offres', 'Offres', current === 'offres' || String(current || '').startsWith('paiement'))}<a href="/guides/">Conseils</a>${isAdmin ? link('#admin', 'Admin', current === 'admin') : ''}</nav><div class="top-actions">${link('#compte', 'Mon compte', current === 'compte', 'btn ghost')}</div>`;
  }

  function subTabs(current) {
    const tabs = [['espace', 'Vue d’ensemble'], ['espace-cv', 'CV'], ['espace-lettres', 'Lettres'], ['espace-analyse', 'Analyse d’offre']];
    return `<nav class="sub" aria-label="Espace de travail">${tabs.map(([id, label]) => link('#' + id, label, id === current)).join('')}</nav>`;
  }

  window.XMS_LAYOUT = Object.freeze({ header, subTabs });
})();
