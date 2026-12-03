/* Page publique : seule page visible sans compte. */
(() => {
  window.XMS_VIEWS = window.XMS_VIEWS || {};

  const sheet = (cls) => `<div class="pub-sheet ${cls}"><i class="h"></i><i></i><i class="m"></i><i></i><i class="s"></i><i class="m"></i><i></i><i class="s"></i></div>`;
  const ARGS = [
    ['Guidé', 'Une question à la fois, avec des suggestions de compétences et de missions pour plus de 30 métiers.'],
    ['Professionnel', '12 modèles de CV sobres et lisibles, pensés pour chaque niveau d’expérience.'],
    ['Complet', 'Vos CV et lettres réunis dans votre espace de travail, avec un bilan métier et des entreprises à contacter.']
  ];
  const STEPS = ['Créez votre compte en une minute.', 'Remplissez votre CV, l’aperçu se met à jour en direct.', 'Rédigez votre lettre et téléchargez vos PDF.'];

  window.XMS_VIEWS.publicPage = () => `<div class="pub">
  <section class="pub-hero">
    <div class="pub-copy">
      <h1>Le CV et la lettre qui donnent envie de vous rencontrer.</h1>
      <p class="pub-lead">Un guide pas à pas, des modèles professionnels et des conseils adaptés à votre métier. Vos documents sont prêts en PDF en quelques minutes.</p>
      <div class="row"><a class="btn primary big" href="#inscription">Créer mon compte gratuitement</a><a class="btn ghost big" href="#connexion">Se connecter</a></div>
      <p class="pub-trust">Gratuit · Vos données restent privées · Hébergé en Europe · <a href="#offres">Options dès 2,90 €, sans abonnement</a></p>
    </div>
    <div class="pub-art" aria-hidden="true">${sheet('a')}${sheet('b')}${sheet('c')}</div>
  </section>
  <section class="pub-args">${ARGS.map(([t, d]) => `<div><h2>${t}</h2><p>${d}</p></div>`).join('')}</section>
  <section class="pub-steps"><h2>Trois étapes</h2><ol>${STEPS.map(s => `<li>${s}</li>`).join('')}</ol><a class="btn primary" href="#inscription">Commencer</a></section>
</div>`;
})();
