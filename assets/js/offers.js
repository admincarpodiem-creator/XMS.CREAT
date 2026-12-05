/* Offres (Essentiel, Plus, Pro), paiement SumUp, encart « Mon offre », CGV. */
(() => {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // Affichage seulement : le serveur fixe les prix réellement payés (netlify/lib/plans.mjs).
  const OFFERS = {
    essentiel: { id: 'essentiel', name: 'Essentiel', price: 'Gratuit', cents: 0, tagline: 'Tout pour créer un bon CV et une bonne lettre.', ai: 3 },
    plus: { id: 'plus', name: 'Plus', price: '2,90 €', cents: 290, tagline: 'Pour adapter chaque candidature à l’annonce.', ai: 50 },
    pro: { id: 'pro', name: 'Pro', price: '5,90 €', cents: 590, tagline: 'Pour une recherche d’emploi intensive et organisée.', ai: 200 }
  };
  const FEATURES = [
    ['CV et lettres illimités, PDF sans filigrane', true, true, true],
    ['Modèles classiques', '4 (ceux de votre niveau)', 'Les 12', 'Les 12'],
    ['Tous les exemples de CV et de lettres', true, true, true],
    ['10 modèles premium (Signature, Angle, Mosaïque, Vague, Clarté…)', false, true, true],
    ['18 modèles exclusifs (Manifeste, Ruban, Cadran, Billet, Nuit…)', false, false, true],
    ['Personnalisation des CV : couleur, police, ordre des rubriques', false, false, true],
    ['Bilan métier', true, true, true],
    ['Recherche d’entreprises qui recrutent (La Bonne Boîte) et entreprises gardées', false, true, true],
    ['Aide IA pour reformuler votre CV', '3 au total', '50 par pass', '200 par pass'],
    ['Lettre adaptée à une annonce par l’IA', false, true, true],
    ['Analyse de votre CV face à une offre, avec historique', false, false, true],
    ['Suivi de vos candidatures et rappels de relance par e-mail', false, false, true],
    ['Vidéos d’entraînement à l’entretien avec un recruteur', '1 sur 3', '3 sur 3', '3 sur 3']
  ];
  const cell = v => v === true ? '<span class="ok" aria-label="Inclus">✓</span>' : v === false ? '<span class="no" aria-label="Non inclus">—</span>' : esc(v);
  const dateFr = iso => new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });

  function offersPage(loggedIn) {
    const cta = id => id === 'essentiel'
      ? `<a class="btn" href="${loggedIn ? '#espace' : '#inscription'}">${loggedIn ? 'Mon espace' : 'Créer mon compte'}</a>`
      : `<a class="btn primary" href="${loggedIn ? '#paiement-' + id : '#inscription'}">Choisir ${OFFERS[id].name}</a>`;
    const cards = Object.values(OFFERS).map(o => `<article class="offer-card${o.id === 'plus' ? ' featured' : ''}"><h2>${o.name}</h2><p class="offer-price">${o.price}${o.cents ? '<span> pour 30 jours</span>' : ''}</p><p>${o.tagline}</p>${o.cents ? '<p class="offer-once">Paiement unique, aucun renouvellement.</p>' : '<p class="offer-once">Gratuit, sans limite de durée.</p>'}${cta(o.id)}</article>`).join('');
    const rows = FEATURES.map(([label, ...v]) => `<tr><th scope="row">${label}</th>${v.map(x => `<td>${cell(x)}</td>`).join('')}</tr>`).join('');
    return `<section class="offers-page"><div class="career-heading"><div class="eyebrow">Nos offres</div><h1>L’essentiel est gratuit. Le reste coûte moins qu’un café.</h1><p>Pas d’abonnement, pas de prélèvement surprise : vous payez une fois, pour 30 jours, et c’est tout.</p></div>
<div class="offer-grid">${cards}</div>
<div class="card offer-table-wrap"><table class="offer-table"><thead><tr><th scope="col">Inclus</th>${Object.values(OFFERS).map(o => `<th scope="col">${o.name}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div>
<p class="hint">Prix TTC. TVA non applicable, art. 293 B du CGI. Voir les <a href="#cgv">conditions générales de vente</a>.</p></section>`;
  }

  function planBoxHtml(state) {
    if (!state) return '<p class="hint">Chargement de votre offre…</p>';
    if (state.error) return `<p class="hint">${esc(state.error)}</p>`;
    const o = OFFERS[state.offer || 'essentiel'];
    const until = state.offer && state.ends_at ? ` jusqu’au ${dateFr(state.ends_at)}` : '';
    const ai = state.ai ? `<p>Aide IA : ${state.ai.used} utilisée${state.ai.used > 1 ? 's' : ''} sur ${state.ai.limit}${state.offer ? ' pour ce pass' : ''}.</p>` : '';
    const buy = state.offer === 'pro' ? '<a class="btn" href="#paiement-pro">Prolonger de 30 jours</a>'
      : state.offer === 'plus' ? '<a class="btn primary" href="#paiement-pro">Passer à Pro</a> <a class="btn" href="#paiement-plus">Prolonger Plus</a>'
        : '<a class="btn primary" href="#offres">Voir les offres</a>';
    return `<h2>Mon offre</h2><p><strong>${o.name}</strong>${until}.</p>${ai}<div class="row">${buy}</div>`;
  }

  async function fetchPlan(getToken, f = fetch) {
    const token = await getToken();
    if (!token) return { error: 'Connectez-vous pour voir votre offre.' };
    const r = await f('/api/mon-offre', { headers: { Authorization: 'Bearer ' + token } }).catch(() => null);
    if (!r || !r.ok) return { offer: null, ai: null, error: 'Impossible d’afficher votre offre pour le moment.' };
    return r.json();
  }

  function paymentPageHtml(offerId) {
    const o = OFFERS[offerId];
    return `<section class="pay-page card" style="max-width:620px"><div class="eyebrow">Paiement sécurisé</div><h1>Pass ${o.name}</h1>
<p>${o.tagline}</p>
<div class="pay-summary"><div><strong>Pass ${o.name} · 30 jours</strong><br><span class="hint">Paiement unique, aucun renouvellement automatique.</span></div><div class="offer-price">${o.price}</div></div>
<p class="hint">Prix TTC. TVA non applicable, art. 293 B du CGI.</p>
<label class="row check"><input type="checkbox" id="payCgv"> <span>J’ai lu et j’accepte les <a href="#cgv" target="_blank" rel="noopener">conditions générales de vente</a>.</span></label>
<label class="row check"><input type="checkbox" id="payWaiver"> <span>Je demande l’accès immédiat à mon pass et je renonce expressément à mon droit de rétractation de 14 jours, conformément à l’article L221-28 du Code de la consommation.</span></label>
<button class="btn primary big" type="button" id="payStart">Payer ${o.price}</button>
<div id="sumup-card"></div><div id="payMsg" aria-live="polite"></div>
<p class="hint">Le paiement est traité par SumUp. XMS.CREAT ne voit jamais vos données bancaires.</p></section>`;
  }

  const loadSdk = () => new Promise((resolve, reject) => {
    if (window.SumUpCard) return resolve(window.SumUpCard);
    const s = document.createElement('script');
    s.src = 'https://gateway.sumup.com/gateway/ecom/card/v2/sdk.js';
    s.onload = () => (window.SumUpCard ? resolve(window.SumUpCard) : reject(new Error('sdk')));
    s.onerror = () => reject(new Error('sdk'));
    document.head.appendChild(s);
  });

  /** Page de paiement : création côté serveur, widget SumUp, confirmation côté serveur. */
  function mountPayment(root, offerId, { getToken, onDone }) {
    const $ = sel => root.querySelector(sel);
    const msg = (html, cls = 'note') => { $('#payMsg').innerHTML = `<div class="${cls}">${html}</div>`; };
    const post = async (url, body) => {
      const token = await getToken();
      if (!token) throw new Error('Votre session a expiré. Reconnectez-vous.');
      const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token }, body: JSON.stringify(body) });
      const out = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(out.error || 'Le service de paiement ne répond pas. Réessayez.');
      return out;
    };
    const confirm = async checkoutId => {
      msg('Vérification du paiement…', 'hint');
      for (let i = 0; i < 6; i++) {
        const r = await post('/api/paiement/confirmer', { checkoutId }).catch(e => ({ status: 'error', error: e.message }));
        if (r.status === 'PAID') {
          $('#sumup-card').innerHTML = '';
          msg(`Merci ! Votre pass ${OFFERS[r.offer || offerId].name} est actif${r.ends_at ? ` jusqu’au ${dateFr(r.ends_at)}` : ''}. <a href="#compte">Voir mon offre</a>`, 'okmsg');
          if (onDone) onDone(r);
          return;
        }
        if (r.status === 'FAILED' || r.status === 'EXPIRED') { msg('Le paiement n’a pas abouti. Aucun montant n’a été prélevé. Vous pouvez réessayer.'); $('#payStart').disabled = false; return; }
        await new Promise(res => setTimeout(res, 2000));
      }
      msg('Paiement en cours de vérification. Votre pass sera activé automatiquement dès sa confirmation par SumUp : consultez « Mon compte » dans quelques minutes.');
    };
    $('#payStart').onclick = async () => {
      if (!$('#payCgv').checked || !$('#payWaiver').checked) return msg('Cochez les deux cases pour continuer.');
      $('#payStart').disabled = true; msg('Préparation du paiement…', 'hint');
      try {
        const { checkoutId } = await post('/api/paiement', { offer: offerId });
        const SumUpCard = await loadSdk().catch(() => { throw new Error('Le formulaire de paiement n’a pas pu se charger. Désactivez un éventuel bloqueur et réessayez.'); });
        $('#payMsg').innerHTML = '';
        SumUpCard.mount({ id: 'sumup-card', checkoutId, locale: 'fr-FR', onResponse: (type) => {
          if (type === 'success') confirm(checkoutId);
          else if (type === 'error' || type === 'fail') { msg('Le paiement a été refusé. Vérifiez votre carte ou essayez-en une autre.'); }
        } });
      } catch (e) { msg(esc(e.message)); $('#payStart').disabled = false; }
    };
  }

  const upgradeNote = feature => {
    const need = feature === 'letter' || feature === 'companies' ? 'Plus' : 'Pro';
    return `Cette fonction est incluse dans l’offre ${need}. <a href="#offres">Voir les offres</a>`;
  };
  /** Message lisible pour une réponse 402 de l’assistant. */
  function assistError(out) {
    if (out && out.error === 'upgrade') return upgradeNote(out.feature);
    if (out && out.error === 'quota') return `Vous avez utilisé vos ${out.limit} aides IA. <a href="#offres">Voir les offres</a>`;
    return esc((out && out.error) || 'Assistant temporairement indisponible.');
  }

  function cgvPage() {
    const g = (window.XMS_CONFIG && XMS_CONFIG.legal) || {};
    return `<div class="card legal" style="max-width:820px"><h1 style="font-size:32px">Conditions générales de vente</h1><p class="hint">En vigueur au 4 décembre 2026.</p>
<h2>1. Vendeur</h2><p>${esc(g.editorName || 'à compléter')}, entrepreneur individuel (EI), nom commercial XMS.CREAT, ${esc(g.address || 'adresse à compléter')}. SIRET : ${g.siret ? esc(g.siret) : 'en cours d’immatriculation'}. Contact : ${esc(g.email || '')}. TVA non applicable, art. 293 B du CGI.</p>
<h2>2. Objet</h2><p>Les présentes conditions s’appliquent à l’achat, sur xms-creat.fr, des pass Plus et Pro donnant accès à des fonctions supplémentaires du service. L’offre Essentiel est gratuite et sans durée limitée.</p>
<h2>3. Offres et prix</h2><p>Pass Plus : 2,90 € TTC. Pass Pro : 5,90 € TTC. Chaque pass donne accès aux fonctions de l’offre pendant 30 jours à compter de son activation, dans les limites indiquées sur la page Offres (nombre d’aides IA notamment). Les pass Plus et Pro donnent notamment accès aux vidéos d’entraînement à l’entretien des niveaux 2 et 3 ; la vidéo du niveau 1 est accessible gratuitement à tout titulaire d’un compte. Le prix payé est celui affiché au moment de la commande.</p>
<h2>4. Aucun renouvellement</h2><p>Un pass est un achat unique. Il n’est jamais renouvelé automatiquement et aucun moyen de paiement n’est conservé. Un e-mail prévient le client 3 jours avant la fin. À la fin des 30 jours, le compte revient à l’offre Essentiel : les CV et lettres restent accessibles, y compris ceux réalisés avec un modèle premium ou personnalisés pendant le pass ; les candidatures, entreprises gardées et analyses restent consultables, sans ajout ni modification. Les vidéos d’entraînement des niveaux 2 et 3 ne sont plus accessibles.</p>
<h2>5. Commande et paiement</h2><p>La commande se fait depuis l’espace client. Le paiement par carte est traité par SumUp ; XMS.CREAT n’a jamais accès aux données bancaires. La commande est définitive une fois le paiement confirmé par SumUp. Un pass Pro acheté pendant un pass Pro, ou un pass Plus acheté pendant un pass Plus ou Pro, prend effet à la fin du pass en cours ; un pass Pro acheté pendant un pass Plus prend effet immédiatement.</p>
<h2>6. Droit de rétractation</h2><p>Le pass donne accès à un contenu numérique fourni immédiatement. Conformément à l’article L221-28 13° du Code de la consommation, le client demande expressément cet accès immédiat et renonce à son droit de rétractation en cochant la case prévue avant le paiement. En cas de problème technique empêchant l’utilisation du pass, contactez-nous : nous trouverons une solution, y compris un remboursement.</p>
<h2>7. Aide par intelligence artificielle</h2><p>Les propositions de l’IA sont des suggestions à relire. Elles ne doivent contenir que des informations vraies, que le client reste seul responsable de vérifier avant d’envoyer ses documents. XMS.CREAT ne garantit pas l’obtention d’un entretien ou d’un emploi.</p>
<h2>8. Vidéos d’entraînement à l’entretien</h2><p>Les vidéos simulent un entretien d’embauche pour permettre au client de s’entraîner. Les recruteurs sont des personnages fictifs : leurs visages et leurs voix sont créés par intelligence artificielle et ne représentent aucune personne ni aucune entreprise réelle. Les questions sont des exemples courants ; un vrai entretien peut se dérouler autrement. Les vidéos sont réservées à un usage personnel : elles ne peuvent pas être copiées, téléchargées pour être diffusées, ni reproduites sans l’accord écrit de XMS.CREAT.</p>
<h2>9. Disponibilité</h2><p>Le service est accessible en ligne, sauf maintenance ou incident. Une interruption de plus de 48 heures pendant un pass donne droit, sur demande, à une prolongation équivalente.</p>
<h2>10. Données personnelles</h2><p>Voir la <a href="#confidentialite">politique de confidentialité</a>.</p>
<h2>11. Réclamations et médiation</h2><p>Pour toute réclamation, écrivez à ${esc(g.email || 'l’adresse de contact')}. En cas de désaccord persistant, le client peut recourir gratuitement au médiateur de la consommation : ${g.mediator ? esc(g.mediator) : 'à compléter'}.</p>
<h2>12. Droit applicable</h2><p>Les présentes conditions sont soumises au droit français.</p></div>`;
  }

  window.XMS_OFFERS = Object.freeze({ OFFERS, offersPage, planBoxHtml, fetchPlan, paymentPageHtml, mountPayment, assistError, upgradeNote, cgvPage });
})();
