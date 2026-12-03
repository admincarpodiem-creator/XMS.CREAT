/* Google Tag Manager (GTM-NBK53HCM) avec consentement préalable (CNIL).
   Rien n’est chargé chez Google tant que la personne n’a pas cliqué « Accepter ».
   Le choix est gardé 6 mois sur cet appareil ; lien « Cookies » pour le changer. */
(() => {
  const GTM_ID = 'GTM-NBK53HCM';
  const KEY = 'xms-consent';
  const MAX_AGE = 182 * 86_400_000; // 6 mois, durée recommandée par la CNIL
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  window.gtag = window.gtag || gtag;

  // Mode consentement Google : tout refusé par défaut.
  gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'denied', functionality_storage: 'granted', security_storage: 'granted', wait_for_update: 500 });

  const read = () => {
    try {
      const v = JSON.parse(localStorage.getItem(KEY) || 'null');
      return v && (v.choice === 'granted' || v.choice === 'denied') && Date.now() - v.at < MAX_AGE ? v.choice : null;
    } catch (e) { return null; }
  };
  const write = choice => { try { localStorage.setItem(KEY, JSON.stringify({ choice, at: Date.now() })); } catch (e) { /* stockage indisponible */ } };

  let loaded = false;
  function loadGtm() {
    if (loaded) return; loaded = true;
    window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
    const s = document.createElement('script');
    s.async = true; s.src = 'https://www.googletagmanager.com/gtm.js?id=' + GTM_ID;
    document.head.appendChild(s);
  }
  function apply(choice) {
    const v = choice === 'granted' ? 'granted' : 'denied';
    gtag('consent', 'update', { ad_storage: v, ad_user_data: v, ad_personalization: v, analytics_storage: v });
    if (v === 'granted') loadGtm();
  }

  function banner() {
    if (document.getElementById('cookieBanner')) return;
    const box = document.createElement('div');
    box.id = 'cookieBanner'; box.className = 'cookie-banner';
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-live', 'polite'); box.setAttribute('aria-label', 'Cookies');
    box.innerHTML = '<p><strong>Cookies de mesure d’audience et de publicité</strong><br>Avec votre accord, nous utilisons les outils de Google pour mesurer la fréquentation du site et l’efficacité de nos annonces. Vous pouvez refuser : le site fonctionne de la même façon. <a href="/#confidentialite">En savoir plus</a></p><div class="cookie-actions"><button type="button" class="btn" data-consent="denied">Refuser</button><button type="button" class="btn primary" data-consent="granted">Accepter</button></div>';
    box.addEventListener('click', e => {
      const b = e.target.closest('[data-consent]'); if (!b) return;
      const was = read();
      write(b.dataset.consent); box.remove();
      // Retrait de l’accord : on recharge pour couper les balises déjà chargées.
      if (was === 'granted' && b.dataset.consent === 'denied' && loaded) location.reload(); else apply(b.dataset.consent);
    });
    document.body.appendChild(box);
  }

  // Lien « Cookies » (pied de page) : rouvre le choix.
  document.addEventListener('click', e => { if (e.target.closest('[data-cookie-settings]')) { e.preventDefault(); banner(); } });

  const choice = read();
  if (choice) apply(choice);
  else if (document.body) banner(); else document.addEventListener('DOMContentLoaded', banner);
  window.XMS_CONSENT = Object.freeze({ open: banner, read });
})();
