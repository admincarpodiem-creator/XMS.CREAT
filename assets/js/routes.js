/* Routage : quelle vue afficher pour une adresse, et qui peut la voir. */
(() => {
  const PUBLIC = ['accueil', 'connexion', 'inscription', 'recuperation', 'confidentialite', 'mentions', 'offres', 'cgv', 'bilan', 'entretien'];
  const PRIVATE = ['espace', 'espace-cv', 'espace-lettres', 'espace-analyse', 'entreprises', 'candidatures', 'compte', 'paiement-plus', 'paiement-pro', 'admin'];
  const LEGACY = {
    tableau: 'espace', niveau: 'espace-cv', assistant: 'espace-cv', modele: 'espace-cv', exemples: 'espace-cv',
    lettre: 'espace-lettres', fonctionnalites: 'accueil', 'comment-ca-marche': 'accueil'
  };

  function resolve(hash, loggedIn) {
    const asked = String(hash || '').replace(/^#/, '');
    let name = asked || 'accueil';
    if (LEGACY[name]) name = LEGACY[name];
    if (!PUBLIC.includes(name) && !PRIVATE.includes(name)) name = loggedIn ? 'espace' : 'accueil';
    if (loggedIn && name === 'accueil') name = 'espace';
    if (loggedIn && name === 'inscription') name = 'espace-cv';
    if (!loggedIn && PRIVATE.includes(name)) return { view: 'connexion', redirect: '#connexion', after: '#' + name };
    const out = { view: name };
    if (asked && asked !== name) out.redirect = '#' + name;
    else if (!asked && name !== 'accueil') out.redirect = '#' + name;
    return out;
  }

  window.XMS_ROUTES = Object.freeze({ resolve, LEGACY, PUBLIC, PRIVATE });
})();
