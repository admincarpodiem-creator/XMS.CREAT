# XMS.CREAT — Pages publiques pour Google (SEO) — Conception

Date : 2026-12-03 · Statut : à valider · Suite de : offres et paiement (projet précédent), espace administrateur (reporté)

## 1. Intention

Faire venir sur xms-creat.fr des personnes qui cherchent sur Google, puis les amener à créer leur CV ou leur lettre chez nous. Les sujets visés sont ceux qu'Anthony a cités : **recherche d'emploi, création de CV, lettre de motivation, entreprises qui recrutent, bilan métier**.

Aujourd'hui, Google ne voit qu'une seule page. Tout le site est une application en une page : les adresses `#offres`, `#cgv`… sont affichées par le JavaScript, sans `sitemap.xml` ni `robots.txt`. Le contenu utile existe déjà dans `assets/js/content.js` (31 métiers dans 9 familles, avec compétences, missions et exemples de réalisations), dans `assets/js/examples.js` (exemples de CV et de lettres) et dans les modèles de lettres par niveau. Il faut maintenant le publier sous forme de vraies pages, chacune à sa propre adresse.

Public : tout le monde, avec un français simple. Cela va du premier emploi à la reconversion ou au poste confirmé, comme pour le reste du site (conception initiale, § 1 et § 9).

## 2. Objectifs, non-objectifs, anti-objectifs

**Objectifs**
- Environ 80 pages HTML statiques, lisibles sans JavaScript, chacune avec son titre, sa description, son adresse canonique et ses liens internes.
- Cinq familles de pages (§ 4) et une page d'entrée par famille.
- `sitemap.xml` et `robots.txt`.
- Chaque page mène à l'outil : « Créer mon CV », « Écrire ma lettre », « Voir les entreprises », « Faire mon bilan ».
- Le bilan métier devient utilisable **sans compte**.

**Non-objectifs (plus tard)**
- Pages par ville (« entreprises qui recrutent à Lyon ») : elles produiraient des milliers de pages presque identiques, que Google pénalise.
- Blog avec publications régulières, ou outil d'écriture d'articles dans l'administration.
- Suivi d'audience. Le site promet « aucun traceur publicitaire » ; Google Search Console suffit et ne dépose rien chez le visiteur.
- Autres langues.

**Anti-objectifs (échec même si « ça marche »)**
- Des pages creuses ou copiées d'un métier à l'autre, avec seulement le nom qui change. Google les ignore ou pénalise tout le site.
- Une page qui promet quelque chose que l'outil ne fait pas.
- Casser l'application : l'espace client, les adresses `#…`, la connexion ou le paiement.
- Des pages lentes ou illisibles sur un téléphone.
- Du vocabulaire technique.

## 3. Approches

- **A. Pages générées à chaque mise en ligne — retenue.** Un script Node lit `content.js`, `examples.js` et des textes rédigés dans `seo/`, puis écrit les pages HTML. Netlify le lance à chaque déploiement. Une seule source pour les métiers ; pages rapides et parfaitement indexables ; ajouter un métier ajoute ses pages. Coût : une commande de fabrication dans `netlify.toml`, qui n'en a pas aujourd'hui.
- **B. Pages écrites à la main.** Rien à fabriquer, mais environ 80 fichiers quasi identiques, qui s'écartent vite du contenu de l'application. Écartée.
- **C. Pages calculées par le serveur à chaque visite (fonctions Netlify).** Plus lent, plus coûteux et plus fragile, pour un contenu qui ne change pas. Écartée.

Choix fait par Claude, Anthony ayant délégué (« fais ce qui est le mieux pour nous »).

## 4. Les pages

Adresses en minuscules, sans accents, avec une barre finale, servies comme `dossier/index.html` (par exemple `/cv/vendeur/`).

| Famille | Adresse | Nombre | Contenu |
|---|---|---|---|
| CV par métier | `/cv/<id-metier>/` | 31 | Intro propre au métier ; aperçu d'un exemple de CV (HTML, personne fictive, contenu tiré du métier) ; compétences à mettre en avant ; missions à décrire ; exemples de réalisations chiffrées ; 3 conseils propres au métier ; bouton « Créer mon CV ». |
| Lettre par métier | `/lettre-de-motivation/<id-metier>/` | 31 | Intro ; exemple de lettre (modèle débutant du site, rempli pour ce métier) ; ce qu'un recruteur de ce métier veut lire ; variante pour un profil expérimenté (2-3 phrases) ; bouton « Écrire ma lettre ». |
| Entreprises qui recrutent | `/entreprises-qui-recrutent/<famille>/` | 9 | Où recrutent les entreprises de ce secteur ; la candidature spontanée expliquée simplement ; les métiers de la famille (liens vers CV et lettre) ; bouton « Voir les entreprises près de chez moi » (outil La Bonne Boîte). |
| Bilan métier | `/bilan-metier/` | 1 | Ce que fait le bilan (5 questions, environ 2 minutes), pour qui, ce qu'il ne fait pas ; les 9 univers et leurs métiers ; bouton « Faire mon bilan ». |
| Guides recherche d'emploi | `/guides/<sujet>/` | 6 | Premier emploi sans expérience ; reconversion ; candidature spontanée ; préparer un entretien ; relancer après une candidature ; CV : les erreurs qui coûtent un entretien. |
| Pages d'entrée | `/cv/`, `/lettre-de-motivation/`, `/entreprises-qui-recrutent/`, `/guides/` | 4 | Courte présentation, puis liste des pages de la famille, regroupées par secteur. |

Total : 82 pages.

**Contenu original obligatoire.** Les données des métiers ne suffisent pas à rendre les pages différentes. Chaque page métier reçoit donc un court texte écrit pour elle : intro (60-90 mots) et 3 conseils pour le CV ; intro et « ce que veut lire le recruteur » pour la lettre. Les guides sont rédigés entièrement (600-1000 mots chacun). Claude rédige ces textes ; Anthony les relit (conception initiale, § 10 : textes d'aide relus par l'utilisatrice).

## 5. Gabarit commun

```
┌───────────────────────────────────────────────┐
│ [logo]            Offres  Se connecter  [Créer un compte] │
├───────────────────────────────────────────────┤
│ Accueil › CV › Vendeur / Vendeuse              │
│ H1 : Exemple de CV vendeur / vendeuse          │
│ intro                                          │
│ [Créer mon CV gratuitement]                    │
│ … sections …                                   │
│ encadré final : appel à l'action               │
│ Voir aussi : lettre · entreprises · métiers proches │
├───────────────────────────────────────────────┤
│ pied de page : liens vers les 4 pages d'entrée, │
│ bilan, offres, mentions, confidentialité, CGV  │
└───────────────────────────────────────────────┘
```

- Même charte que le site : `assets/css/app.css`, logo `assets/img/xms-creat-logo.svg` (PR #7), plus une petite feuille `assets/css/seo.css` pour la mise en page des articles. Aucun JavaScript nécessaire à la lecture.
- En-tête statique : logo vers `/` et liens vers `/#offres`, `/#connexion`, `/#inscription`. Les boutons d'action pointent vers l'application : `/#inscription` pour créer son CV ou sa lettre, `/#entreprises` pour les entreprises, `/#bilan` pour le bilan. Après connexion, l'application ramène déjà la personne vers la page demandée (`after` dans `routes.js`).
- Dans chaque `<head>` : `<title>` unique (moins de 60 caractères), `meta description` (moins de 155), `link rel=canonical` absolu en `https://xms-creat.fr/…`, balises Open Graph, favicon. Données structurées JSON-LD : `BreadcrumbList` partout, et `Article` pour les guides.
- Fil d'Ariane visible ; un seul H1 ; titres de section en H2.
- Accessible et lisible à 360 px de large, avec des contrastes suffisants (conception initiale, § 9).

## 6. Fabrication

- Script `scripts/build-seo.mjs` (Node 22, sans dépendance) :
  - charge `content.js` et `examples.js` dans un contexte `vm`, comme le font déjà les tests ;
  - lit les textes rédigés dans `seo/` (un fichier JSON pour les textes par métier, un fichier par guide) ;
  - écrit les pages dans les dossiers publiés (`cv/`, `lettre-de-motivation/`, `entreprises-qui-recrutent/`, `bilan-metier/`, `guides/`), puis `sitemap.xml` et `robots.txt` à la racine.
- Les fichiers générés **ne sont pas suivis par git** (`.gitignore`) : leur seule source est le script.
- `netlify.toml` : `command = "node scripts/build-seo.mjs"` ; `publish` reste `"."`. `package.json` gagne `npm run build:seo`.
- Le script échoue, et donc le déploiement aussi, si un métier n'a pas ses textes rédigés, si un titre ou une adresse est en double, ou si un lien interne ne mène nulle part. Une page creuse ne peut donc pas partir en ligne.
- `robots.txt` : tout autorisé, avec l'adresse du sitemap. Le sitemap liste les 82 pages et l'accueil, avec la date de fabrication.
- Netlify sert `/cv/vendeur/` à partir de `cv/vendeur/index.html` sans configuration. Aucune redirection existante n'est touchée. La CSP n'a pas besoin de changer : un bloc JSON-LD n'est pas du script exécuté.

## 7. Changements dans l'application

- `routes.js` : `bilan` passe de `PRIVATE` à `PUBLIC`. La vue (`viewCareerQuiz` dans `app.js`) gère déjà l'absence de compte : à la fin, le bouton mène à `#inscription`. Le lien « Bilan métier » est ajouté aux liens de l'en-tête des visiteurs non connectés.
- `index.html` : le pied de page statique gagne des liens vers les quatre pages d'entrée et `/bilan-metier/`, pour que Google les découvre depuis l'accueil. La balise `<title>` et la description de l'accueil restent inchangées.

## 8. Tests

- Tests unitaires (`npm test`) sur le script :
  - une page par métier et par famille, plus les guides et les pages d'entrée ;
  - titres et descriptions uniques et de la bonne longueur ;
  - adresse canonique correcte ;
  - un seul H1 par page ;
  - tous les liens internes résolus ;
  - échec si un texte rédigé manque ;
  - le sitemap contient exactement les pages fabriquées.
- `routes.test.mjs` : `#bilan` accessible sans compte.
- Test du navigateur : le bilan se fait de bout en bout sans compte, et une page `/cv/…` s'affiche correctement à 360 px.

## 9. Laissé au constructeur

- Rédaction des textes : 31 intros et conseils CV, 31 intros lettre, 9 textes de secteur, 6 guides, bilan. À faire relire par Anthony.
- Identité fictive des exemples (prénoms variés, villes françaises).
- Choix des « métiers proches » : les autres métiers de la même famille.
- Mise en page exacte de l'aperçu de CV dans la page.

## 10. Après la mise en ligne (à faire par Anthony)

Déclarer le site dans Google Search Console (vérification par fichier ou par enregistrement DNS), puis y soumettre `https://xms-creat.fr/sitemap.xml`.
