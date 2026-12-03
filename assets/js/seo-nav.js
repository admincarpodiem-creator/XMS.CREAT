/* Pages publiques : une personne déjà connectée voit « Mon espace » au lieu de « Se connecter » / « Créer un compte ». */
(() => {
  let connected = false;
  try { connected = Object.keys(localStorage).some(k => /^sb-.+-auth-token$/.test(k)); } catch { /* stockage indisponible */ }
  if (!connected) return;
  const box = document.querySelector('header.top .top-actions');
  if (box) box.innerHTML = '<a class="btn ghost" href="/#bilan">Bilan métier</a><a class="btn ghost" href="/#offres">Offres</a><a class="btn primary" href="/#espace">Mon espace</a>';
})();
