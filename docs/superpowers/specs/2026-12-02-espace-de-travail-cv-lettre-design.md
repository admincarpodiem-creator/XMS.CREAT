# XMS.CREAT — Page publique, espace de travail, CV et lettre

Date : 2 décembre 2026 · Statut : validé par le porteur du projet (maquettes v3 : https://claude.ai/artifact/6XcbwFGKY84CtqtYwabEnu)

## Intention

Sur `xms-creat.fr`, un visiteur non connecté ne peut rien faire : « Créer mon CV » et « Créer une lettre » renvoient vers la connexion, la page d'accueil est chargée et contient un grand espace vide. Le porteur veut un site sobre et professionnel : une page publique qui donne envie de créer un compte, puis un espace client où tout se passe, avec une section CV et lettre de motivation soignée et des exemples de CV **et** de lettres.

## Objectifs

1. **Page publique** professionnelle et engageante, seule partie visible sans compte.
2. **Espace client** (connexion obligatoire) avec un menu de trois entrées : **Espace de travail · Bilan métier · Entreprises**.
3. **Espace de travail** (ancien « Mes documents ») avec trois onglets : **Vue d'ensemble · CV · Lettres**. C'est la page d'arrivée après connexion.
4. **CV** et **lettre** refaits dans le style sobre : formulaire à gauche, feuille en aperçu direct à droite, export PDF.
5. **Exemples** de CV et de lettres, accessibles uniquement depuis l'espace de travail (« Voir des exemples de CV », « Partir d'un exemple »).
6. **Fautes** corrigées dans tout le texte touché.
7. **Adresse** : `xms-creat.fr` redevient l'adresse canonique.

## Non-objectifs

- Le Bilan métier et les Entreprises gardent leur contenu et leur logique actuels ; ils sont seulement déplacés dans l'espace client et habillés du nouveau style (menu, en-tête). On les retravaillera plus tard.
- Pas d'accès sans compte, pas de mode invité.
- Pas de changement de base de données, d'hébergement, de fonction IA, ni de génération PDF directe (le PDF reste « Imprimer → Enregistrer au format PDF »).
- Mentions légales et réglages Supabase restants : hors périmètre.

## Anti-objectifs (échec même si « ça marche »)

- Un visiteur qui voit des exemples ou des formulaires sans compte.
- Une page publique vide ou austère qui ne donne pas envie.
- Des CV ou lettres déjà enregistrés par les utilisateurs qui ne s'ouvrent plus.
- Un écran plus chargé qu'aujourd'hui.

## Contraintes

- Site statique sans compilation, servi par Netlify depuis `main` ; JavaScript simple chargé par `<script>`.
- La CSP de `netlify.toml` limite les sources ; aucun nouveau service externe.
- Données existantes : tables `resumes` et `cover_letters` (JSON `content`, `schemaVersion: 1`), brouillons dans `localStorage` (`xms.creat.draft`, `xms.creat.letter`). Le format doit rester lisible.
- Français correct, ton professionnel, écriture inclusive limitée aux formes déjà en place (« prêt(e) »).
- Accessibilité de base : cibles de 44 px, focus visible, contrastes suffisants.

## Approches envisagées

1. **Retoucher `app.js` sur place.** Rapide, mais le fichier fait 88 Ko en lignes très compactes : chaque correction risque d'en casser une autre, et l'épuration reste limitée.
2. **Reconstruire la partie publique, l'espace de travail, le CV et la lettre dans des fichiers séparés, sans outil de construction (retenue).** Le Bilan et les Entreprises restent dans le code actuel, appelés depuis le nouveau menu. Résultat propre, même hébergement, migrable ensuite pour le Bilan et les Entreprises.
3. **Tout refaire avec un framework.** Trop lourd, ajoute une étape de construction.

Choix du porteur : approche 2 (proposée, non contestée).

## Décisions du porteur

- Compte obligatoire pour tout sauf la page publique.
- Style **sobre** (maquette A) : Inter, encre `#16213a`, fond blanc cassé, accent corail `#e5533d` utilisé avec parcimonie, beaucoup d'espace.
- Page publique : accroche forte, courte présentation, « Créer mon compte gratuitement » + « Se connecter », ligne de confiance, illustration décorative de feuilles (pas de vrais exemples), trois arguments, « Trois étapes », dernier bouton.
- Menu connecté : Espace de travail · Bilan métier · Entreprises (+ « Mon compte » à droite).
- Espace de travail = page d'arrivée après connexion ; CV et lettre rangés dedans en onglets.
- Exemples seulement dans l'espace client.

## Conception

### Écrans et adresses

| Adresse | Écran | Accès |
|---|---|---|
| `#accueil` (défaut) | Page publique | tous ; un utilisateur connecté est envoyé vers `#espace` |
| `#connexion`, `#inscription`, `#recuperation` | Comptes (logique actuelle, restylée) | tous |
| `#confidentialite`, `#mentions` | Pages légales actuelles | tous |
| `#espace` | Espace de travail · Vue d'ensemble | connecté |
| `#espace-cv` | Onglet CV : liste des CV, « Nouveau CV », exemples, puis éditeur | connecté |
| `#espace-lettres` | Onglet Lettres : liste des lettres, « Nouvelle lettre », exemples, puis éditeur | connecté |
| `#bilan`, `#entreprises` | Écrans actuels, dans le nouveau cadre | connecté |
| `#compte` | Mon compte (actuel, restylé) | connecté |

Anciennes adresses (`#tableau`, `#niveau`, `#assistant`, `#modele`, `#lettre`, `#exemples`, `#fonctionnalites`, `#comment-ca-marche`) : redirigées vers la nouvelle adresse équivalente pour ne pas casser les liens et favoris. Adresses avec des tirets, sans barre oblique (ma décision : plus simple et compatible avec le routage actuel par `location.hash`).

### Vue d'ensemble

« Bonjour {prénom} », boutons « Nouveau CV » et « Nouvelle lettre », puis deux rangées de vignettes (vraie feuille réduite) : CV, puis lettres, chacune avec titre et date de modification, et une tuile « + Nouveau ». Clic sur une vignette : ouvre le document dans l'éditeur. État vide : une phrase et les deux boutons.

### Éditeur de CV

- Démarrage : choix du niveau (Débutant, Intermédiaire, Confirmé — les trois cartes actuelles, allégées), ou « Voir des exemples de CV » pour partir d'un exemple.
- Étapes une par une, barre de progression et « Étape n sur N ». Les étapes et l'ordre par niveau restent ceux du code actuel (`STEPS`).
- Aperçu A4 en direct à droite (dessous sur mobile). Suggestions de compétences et de missions en pastilles cliquables (catalogue actuel de `content.js`).
- Dernière étape : choix du modèle (12 modèles actuels, vignettes), puis « Télécharger en PDF », « Enregistrer », « Faire ma lettre ».
- Enregistrement : même format JSON qu'aujourd'hui dans `resumes`. Brouillon local conservé.

### Éditeur de lettre

- Démarrage : « Nouvelle lettre » vierge, « Remplir avec mon CV » (logique actuelle), ou « Partir d'un exemple ».
- Champs : poste visé, entreprise, texte de l'annonce (facultatif), choix du modèle de lettre (`LETTERS`, 2 par niveau), paragraphes modifiables.
- Aperçu A4 en direct à droite : coordonnées, destinataire, lieu et date, objet, corps, signature.
- « Télécharger en PDF », « Enregistrer ». Même format dans `cover_letters`.

### Exemples

- CV : les exemples actuels (`CV_EXAMPLES`), affichés en vignettes filtrables par niveau ; « Utiliser cet exemple » crée un nouveau CV prérempli.
- Lettres : **nouveaux exemples à rédiger**, 6 lettres complètes (2 par niveau, sur des métiers déjà présents dans le catalogue), même présentation ; « Utiliser cet exemple » crée une lettre préremplie.

### Page publique

Comme la maquette : en-tête (logo, Se connecter, Créer un compte), bloc principal avec accroche, texte, boutons, ligne de confiance et illustration de trois feuilles stylisées (pas de texte lisible), trois arguments, trois étapes, appel final, pied de page (Confidentialité · Mentions légales). Le grand espace vide actuel disparaît avec l'ancienne page.

### Code

- `index.html` : nouvel en-tête/pied, chargement des nouveaux fichiers.
- `assets/css/app.css` : nouveau socle sobre (variables, en-tête, boutons, champs, cartes, mise en page éditeur) ; les styles des feuilles A4 et des modèles de CV sont conservés.
- Nouveaux fichiers (ma décision sur le découpage) : `assets/js/public.js` (page publique), `assets/js/workspace.js` (espace de travail, vignettes), `assets/js/cv.js` (éditeur CV), `assets/js/letter.js` (éditeur lettre), `assets/js/examples.js` (exemples CV et lettres). `app.js` garde le routeur, l'authentification, le stockage, le Bilan, les Entreprises et le compte, et délègue aux nouveaux fichiers. Le rendu des modèles de CV (`cvHtml`) est déplacé dans `cv.js` sans changer son résultat.
- Canonique et `og:url` : `https://xms-creat.fr/`.

### Fautes

Relecture de tout le texte visible des écrans touchés et de `content.js` (métiers, qualités, reformulations, lettres) : orthographe, accords, apostrophes typographiques cohérentes, espaces avant « : ; ? ! » (espace fine insécable ou espace insécable, au choix du constructeur mais cohérent).

## Vérifications attendues

- Navigation complète dans un navigateur : visiteur (page publique, aucun accès aux écrans connectés), puis compte connecté (vue d'ensemble, nouveau CV de bout en bout, PDF, enregistrement, nouvelle lettre depuis le CV et depuis un exemple, réouverture d'un document existant, Bilan, Entreprises, compte, déconnexion).
- Un CV et une lettre créés avec l'ancienne version s'ouvrent correctement.
- Aucune erreur dans la console, aucune violation CSP, affichage correct à 360 px, 768 px et 1280 px.
- Livraison par une pull request, vérifiée sur la version de test Netlify avant fusion.

## Laissé au constructeur

- Le texte exact de la page publique (dans l'esprit de la maquette, sans promesse invérifiable ni faux témoignage).
- Le contenu des 6 lettres d'exemple.
- Les détails de mise en page sous 600 px.

## À vérifier hors code (signalé, non bloquant)

- La connexion Google et les liens des e-mails doivent fonctionner depuis `xms-creat.fr` : ajouter `https://xms-creat.fr` et `https://xms-creat.fr/**` dans Supabase → Authentication → URL Configuration, et l'origine `https://xms-creat.fr` dans le client Google, si ce n'est pas déjà fait.
