/* Page publique : la recherche d'emploi de A à Z. */
(() => {
  window.XMS_VIEWS = window.XMS_VIEWS || {};

  const sheet = (cls) => `<div class="pub-sheet ${cls}"><i class="h"></i><i></i><i class="m"></i><i></i><i class="s"></i><i class="m"></i><i></i><i class="s"></i></div>`;
  const STEPS = [
    ['Trouver mon métier', 'Un bilan rapide pour savoir vers quels métiers aller, même sans expérience.'],
    ['Créer mon CV', 'Une question à la fois, avec des suggestions pour plus de 30 métiers. PDF prêt en quelques minutes.'],
    ['Écrire ma lettre', 'Construite à partir de votre CV, et adaptée à chaque annonce avec l’IA.'],
    ['Trouver qui recrute', 'Les entreprises autour de chez vous qui ont le plus de chances d’embaucher pour votre métier.'],
    ['Suivre mes candidatures', 'Où vous avez postulé, quand relancer, vos entretiens : rien ne se perd.']
  ];

  window.XMS_VIEWS.publicPage = () => `<div class="pub">
  <section class="pub-hero">
    <div class="pub-copy">
      <h1>Trouvez votre prochain emploi, de A à Z.</h1>
      <p class="pub-lead">Bilan métier, CV, lettre de motivation, entreprises qui recrutent près de chez vous et suivi de vos candidatures : tout au même endroit. CV et lettres gratuits, pour toujours.</p>
      <div class="row"><a class="btn primary big" href="#inscription">Commencer gratuitement</a><a class="btn ghost big" href="#offres">Voir les offres</a></div>
      <p class="pub-trust">✓ Sans abonnement · ✓ Vos données restent privées · ✓ Hébergé en Europe · Déjà inscrit ? <a href="#connexion">Se connecter</a></p>
    </div>
    <div class="pub-art" aria-hidden="true">${sheet('a')}${sheet('b')}
      <div class="pub-company"><strong>Électricité Rhône</strong><span class="badge-hiring">Recrute souvent</span><small>Lyon 7e · 50 à 99 salariés</small><b>Écrire ma lettre →</b></div>
    </div>
  </section>
  <section class="pub-journey"><h2>Votre recherche en cinq étapes</h2>
    <ol>${STEPS.map(([t, d]) => `<li><h3>${t}</h3><p>${d}</p></li>`).join('')}</ol>
  </section>
  <section class="pub-edge">
    <div><div class="eyebrow">Ce que les autres sites de CV ne font pas</div>
      <h2>Postulez là où vous avez le plus de chances d’être embauché.</h2>
      <p>Indiquez votre métier et votre ville : XMS.CREAT vous montre les entreprises qui recrutent le plus pour ce métier autour de chez vous, grâce aux données publiques de La Bonne Boîte (France Travail). En un clic, votre lettre de candidature spontanée est prête. Inclus dans les offres Plus et Pro.</p>
      <a class="btn primary" href="#offres">Voir les offres</a></div>
  </section>
  <section class="pub-price">
    <h2>Honnête sur les prix.</h2>
    <p>L’essentiel est gratuit, pour toujours. Des options dès <strong>2,90 €</strong> pour 30 jours, en paiement unique : jamais d’abonnement, jamais de prélèvement surprise. Beaucoup de sites de CV facturent 20 à 30 € par mois après un essai à quelques centimes.</p>
    <div class="row"><a class="btn primary" href="#inscription">Créer mon compte gratuitement</a><a class="btn ghost" href="#offres">Comparer les offres</a></div>
  </section>
</div>`;
})();
