/* Mesure d'audience anonyme : page vue + site d'origine. Ni cookie, ni identifiant. Respecte « Do Not Track ». */
(() => {
  if (navigator.doNotTrack === '1' || window.doNotTrack === '1' || !navigator.sendBeacon) return;
  let first = true, last = null;
  const send = () => {
    const p = location.pathname === '/' && location.hash ? location.hash : location.pathname;
    if (p === last) return; // une redirection déclenche deux changements d’adresse : une seule page vue
    last = p;
    const r = first ? document.referrer : location.origin;
    first = false;
    try { navigator.sendBeacon('/api/v', new Blob([JSON.stringify({ p, r })], { type: 'application/json' })); } catch { /* sans importance */ }
  };
  send();
  window.addEventListener('hashchange', send);
})();
