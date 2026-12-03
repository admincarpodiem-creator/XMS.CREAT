# Page publique, espace de travail, CV et lettre — Plan de mise en œuvre

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remplacer l'accueil chargé par une page publique sobre, regrouper CV et lettre dans un « Espace de travail » réservé aux comptes, avec exemples de CV et de lettres, et corriger les fautes.

**Architecture:** Site statique sans compilation. Les nouveaux écrans vivent dans des scripts classiques (`routes.js`, `layout.js`, `public.js`, `workspace.js`, `cv.js`, `letter.js`, `examples.js`) qui exposent des fonctions pures sur `window.XMS_*` et sont chargés avant `app.js`. `app.js` garde l'état (`R`, `L`, `user`, `sb`), l'authentification, le stockage, le Bilan, les Entreprises et le compte, et appelle ces fonctions. Les fonctions pures sont testées sous Node avec `node:test` en chargeant les scripts dans un contexte `vm`.

**Tech Stack:** HTML/CSS/JavaScript sans dépendance front, Supabase JS 2.119.0 (CDN), Netlify, Node 22 (`node --test`) pour les tests.

**Spec:** `docs/superpowers/specs/2026-12-02-espace-de-travail-cv-lettre-design.md`

## Global Constraints

- Aucune étape de construction ; chaque nouveau fichier est un `<script src>` classique, chargé dans `index.html` avant `app.js`, sans `import`.
- Aucun nouveau domaine externe (CSP de `netlify.toml` inchangée).
- Format des données inchangé : `schemaVersion: 1` ; tables `resumes` (`title`, `level`, `template_id`, `content`) et `cover_letters` (`title`, `job_title`, `company`, `resume_id`, `content`) ; clés `localStorage` `xms.creat.draft` et `xms.creat.letter`.
- Style sobre : police Inter ; `--ink:#16213a`, `--bg:#fbfaf8`, `--line:#e6e3de`, `--muted:#5a6275`, `--acc:#e5533d` (accent seulement : soulignement d'onglet actif, liens d'action, pastilles) ; bouton principal fond `--ink`, texte blanc.
- Cibles cliquables ≥ 44 px, focus visible, mise en page correcte à 360, 768 et 1280 px.
- Tout texte venant de l'utilisateur ou de la base passe par `esc()` avant d'entrer dans du HTML.
- Typographie française dans tout texte visible nouveau ou modifié : apostrophe `’`, espace insécable U+00A0 avant `:`, espace fine insécable U+202F avant `; ! ?`, guillemets `« »` avec U+00A0 à l'intérieur.
- Canonique et `og:url` : `https://xms-creat.fr/`.

## Review Focus

- **Ancien document enregistré** (CV ou lettre créé avant la refonte, `templateId` ancien) : s'ouvre et s'affiche à l'identique. → Test de Task 5 (`cvHtml` identique à la référence) et de Task 6 (lettre ancienne).
- **Ancien favori ou lien d'e-mail** (`#tableau`, `#assistant`, `#lettre`…), connecté ou non : arrive sur le nouvel écran équivalent, après connexion si besoin. → Tests de Task 1.
- **Brouillon local d'avant la refonte** dans `localStorage` : repris dans l'éditeur sans erreur. → Vérification manuelle de Task 8.
- **Titre de document ou nom contenant `<`, `&`, `"`** : affiché tel quel, jamais interprété. → Test d'échappement de Task 4.
- **Écran de 360 px** : aperçu A4 sous le formulaire, sans débordement horizontal. → Vérification de Task 9.

---

### Task 1: Routage et contrôle d'accès

**Files:**
- Create: `assets/js/routes.js`
- Create: `tests/helpers/load.mjs`, `tests/routes.test.mjs`
- Modify: `package.json` (ajouter `"scripts": {"test": "node --test tests/"}`, `"type"` inchangé)

**Interfaces:**
- Produces: `window.XMS_ROUTES.resolve(hash: string, loggedIn: boolean) -> { view: string, redirect?: string, after?: string }`
  - `view` ∈ `accueil, connexion, inscription, recuperation, confidentialite, mentions, espace, espace-cv, espace-lettres, bilan, entreprises, compte`.
  - `redirect` : hash à mettre dans `location.hash` (avec `#`), quand l'adresse doit changer.
  - `after` : hash à rouvrir après connexion.
- Produces: `window.XMS_ROUTES.LEGACY` = `{tableau:'espace', niveau:'espace-cv', assistant:'espace-cv', modele:'espace-cv', exemples:'espace-cv', lettre:'espace-lettres', fonctionnalites:'accueil', 'comment-ca-marche':'accueil'}`.
- Produces: `tests/helpers/load.mjs` → `loadScripts(files: string[], extraGlobals?: object) -> window` (crée un contexte `vm` avec un objet `window` = contexte, exécute les fichiers dans l'ordre, renvoie `window`).

- [ ] **Step 1: Write the failing tests** in `tests/routes.test.mjs`:
  - `resolve('', false)` → `{view:'accueil'}` ; `resolve('#accueil', true)` → `{view:'espace', redirect:'#espace'}`.
  - `resolve('#espace-cv', false)` → `{view:'connexion', redirect:'#connexion', after:'#espace-cv'}`.
  - `resolve('#bilan', false)` et `resolve('#entreprises', false)` → `view:'connexion'`, `after` égal au hash demandé.
  - `resolve('#assistant', true)` → `{view:'espace-cv', redirect:'#espace-cv'}` ; `resolve('#tableau', false)` → `{view:'connexion', redirect:'#connexion', after:'#espace'}`.
  - `resolve('#mentions', false)` → `{view:'mentions'}` ; `resolve('#inconnu', true)` → `{view:'espace', redirect:'#espace'}` ; `resolve('#inconnu', false)` → `{view:'accueil', redirect:'#accueil'}`.
- [ ] **Step 2: Run** `npm test` — Expected: FAIL (`routes.js` absent).
- [ ] **Step 3: Implement** `routes.js` (IIFE, `window.XMS_ROUTES = {resolve, LEGACY}`), `load.mjs`, script `test`.
- [ ] **Step 4: Run** `npm test` — Expected: PASS.
- [ ] **Step 5: Commit** `git commit -m "Ajouter le routage et le contrôle d’accès de l’espace client"`.

### Task 2: Cadre visuel, en-tête et menus

**Files:**
- Create: `assets/js/layout.js`, `tests/layout.test.mjs`
- Modify: `index.html` (en-tête vide `<header class="top" id="top"></header>`, pied de page, ordre des scripts : `config, content, routes, layout, public, workspace, examples, cv, letter, app`, canonique et `og:url` `https://xms-creat.fr/`)
- Modify: `assets/css/app.css` (remplacer les styles d'interface — en-tête, boutons, champs, cartes, accueil, tableau de bord — par le socle sobre ; conserver tels quels les blocs `.page`, `.cv*`, `.letter`, `@page`, `@media print`)

**Interfaces:**
- Produces: `window.XMS_LAYOUT.header({ loggedIn: boolean, current: string }) -> string`
  - Déconnecté : logo `XMS.CREAT` (lien `#accueil`), lien « Se connecter » (`#connexion`), bouton principal « Créer un compte » (`#inscription`).
  - Connecté : logo (lien `#espace`), menu `Espace de travail` (`#espace`, actif aussi pour `espace-cv` et `espace-lettres`), `Bilan métier` (`#bilan`), `Entreprises` (`#entreprises`) ; à droite « Mon compte » (`#compte`). Lien actif : `aria-current="page"`.
- Produces: `window.XMS_LAYOUT.subTabs(current: 'espace'|'espace-cv'|'espace-lettres') -> string` : onglets « Vue d’ensemble », « CV », « Lettres », actif avec `aria-current="page"`.

- [ ] **Step 1: Write the failing tests**: connecté → le HTML contient exactement les liens `#espace`, `#bilan`, `#entreprises`, `#compte` et aucun `#inscription` ; `current:'espace-cv'` → `aria-current` sur `#espace` ; déconnecté → contient `#connexion` et `#inscription`, aucun `#bilan` ; `subTabs('espace-lettres')` → `aria-current` sur l'onglet « Lettres » uniquement.
- [ ] **Step 2: Run** `npm test` — Expected: FAIL.
- [ ] **Step 3: Implement** `layout.js`, la nouvelle structure de `index.html` et le socle CSS (variables des Global Constraints, `.top`, `.nav`, `.btn`, `.btn.primary`, `.field`, `.card`, `.sub`, `.wrap` largeur max 1100 px).
- [ ] **Step 4: Run** `npm test` — Expected: PASS.
- [ ] **Step 5: Commit** `git commit -m "Nouveau cadre sobre : en-tête, menus et socle CSS"`.

### Task 3: Page publique

**Files:**
- Create: `assets/js/public.js`, `tests/public.test.mjs`

**Interfaces:**
- Produces: `window.XMS_VIEWS.publicPage() -> string`.

Contenu (copie fixée par la maquette validée) : titre « Le CV et la lettre qui donnent envie de vous rencontrer. » ; texte « Un guide pas à pas, des modèles professionnels et des conseils adaptés à votre métier. Vos documents sont prêts en PDF en quelques minutes. » ; boutons « Créer mon compte gratuitement » (`#inscription`) et « Se connecter » (`#connexion`) ; ligne « Gratuit · Vos données restent privées · Hébergé en Europe » ; illustration de trois feuilles stylisées en HTML/CSS (lignes grises, aucun texte lisible, `aria-hidden="true"`) ; trois arguments « Guidé », « Professionnel », « Complet » ; section « Trois étapes » ; bouton final « Commencer » (`#inscription`).

- [ ] **Step 1: Write the failing tests**: le HTML contient le titre exact, `href="#inscription"` au moins deux fois, `href="#connexion"`, les trois arguments ; ne contient ni `#espace`, ni `#bilan`, ni « Exemple ».
- [ ] **Step 2: Run** `npm test` — Expected: FAIL.
- [ ] **Step 3: Implement** `public.js` et ses styles (grille deux colonnes au-dessus de 760 px, une colonne en dessous ; aucune section de hauteur fixe, pour supprimer l'espace vide actuel).
- [ ] **Step 4: Run** `npm test` — Expected: PASS.
- [ ] **Step 5: Commit** `git commit -m "Page publique professionnelle"`.

### Task 4: Espace de travail — vue d'ensemble

**Files:**
- Create: `assets/js/workspace.js`, `tests/workspace.test.mjs`

**Interfaces:**
- Consumes: `XMS_LAYOUT.subTabs`.
- Produces: `window.XMS_VIEWS.workspace({ name: string, resumes: Row[], letters: Row[], thumbs: { [id: string]: string } }) -> string`
  - `Row` = `{ id, title, updated_at, level? }` (colonnes déjà lues par l'ancien `viewDashboard`).
  - `thumbs[id]` : HTML de la feuille réduite (produit par `app.js` avec `cvHtml` / `letterHtml`) ; absent → vignette grise neutre.
  - Chaque document : `<article data-id data-kind="cv|letter">` avec vignette, titre, « Modifié le jj/mm/aaaa », et boutons `data-act="open|dup|ren|del"` (mêmes actions que l'ancien tableau de bord).
  - Tuiles « + Nouveau CV » (`data-act="new-cv"`) et « + Nouvelle lettre » (`data-act="new-letter"`).
  - État vide (aucun document) : « Votre espace est prêt. Commencez par votre CV. » + les deux boutons.

- [ ] **Step 1: Write the failing tests**: avec 2 CV et 1 lettre → 3 `<article>`, `data-kind` corrects, date au format `fr-FR` ; titre `<b>&"x` rendu échappé (`&lt;b&gt;&amp;&quot;x`) ; listes vides → phrase d'état vide présente ; `name:''` → « Bonjour » sans nom.
- [ ] **Step 2: Run** `npm test` — Expected: FAIL.
- [ ] **Step 3: Implement** `workspace.js` ; dans `app.js`, remplacer `viewDashboard` par `viewWorkspace()` qui charge `resumes` (avec `content`) et `cover_letters` (avec `content`), calcule `thumbs`, rend `XMS_VIEWS.workspace` et rebranche les actions existantes (ouvrir, dupliquer, renommer, supprimer) ; « new-cv » → `#espace-cv` en mode nouveau, « new-letter » → `#espace-lettres` en mode nouveau.
- [ ] **Step 4: Run** `npm test` — Expected: PASS.
- [ ] **Step 5: Commit** `git commit -m "Espace de travail : vue d’ensemble avec vignettes"`.

### Task 5: Onglet CV

**Files:**
- Create: `assets/js/cv.js`, `tests/cv.test.mjs`, `tests/fixtures/cv-reference.html`
- Modify: `assets/js/app.js` (retirer `sectionHtml`, `cvHtml`, `measure`, `tplFor`, `viewLevel`, `chooseLevel`, `field`, `stepBody`, `viewWizard`, `bindWizard`, `refreshPreview`, `scalePreview`, `viewTemplate` ; les appeler via `XMS_CV`)

**Interfaces:**
- Produces: `window.XMS_CV.cvHtml(r, t) -> string` et `window.XMS_CV.sectionHtml(key, r) -> string` — résultat identique à l'actuel, octet pour octet.
- Produces: `window.XMS_CV.mount(ctx) -> void`, `ctx = { app: HTMLElement, getR(): Resume|null, setR(r): void, persist(): void, save(): Promise<void>, go(hash): void, esc, data: window.XMS_DATA }`. Rend dans `app` : en-tête de l'onglet (`subTabs('espace-cv')`), puis selon l'état : choix du niveau (si `getR()` est nul), étape courante + aperçu, ou choix du modèle (dernière étape) avec « Télécharger en PDF », « Enregistrer », « Faire ma lettre » (`#espace-lettres`). Lien « Voir des exemples de CV » sur chaque étape (ouvre la galerie de Task 7).
- Mise en page : formulaire à gauche, aperçu A4 à droite (collant au-dessus de 760 px), sous le formulaire en dessous ; barre de progression + « Étape n sur N » ; suggestions en pastilles.

- [ ] **Step 1: Capturer la référence** : avant toute modification, exécuter l'actuel `cvHtml` (via `window.__xms.cvHtml` dans un navigateur ou en chargeant `app.js` dans `vm` avec un DOM minimal) sur `resumeForExample(CV_EXAMPLES[2])` avec le modèle `int-A`, et enregistrer le résultat dans `tests/fixtures/cv-reference.html`.
- [ ] **Step 2: Write the failing test**: `XMS_CV.cvHtml` sur la même entrée renvoie exactement le contenu de la référence ; un CV dont `templateId` est vide ou inconnu utilise le premier modèle du niveau sans erreur.
- [ ] **Step 3: Run** `npm test` — Expected: FAIL.
- [ ] **Step 4: Implement** `cv.js` (déplacement des fonctions de rendu, puis `mount` avec la nouvelle mise en page) et le branchement dans `app.js` pour la vue `espace-cv`.
- [ ] **Step 5: Run** `npm test` — Expected: PASS.
- [ ] **Step 6: Commit** `git commit -m "Onglet CV dans l’espace de travail"`.

### Task 6: Onglet Lettres

**Files:**
- Create: `assets/js/letter.js`, `tests/letter.test.mjs`
- Modify: `assets/js/app.js` (retirer `buildLetter`, `letterHtml`, `joinQualities`, `keyExperience`, `viewLetter`)

**Interfaces:**
- Produces: `window.XMS_LETTER.buildLetter(r, target, templateId) -> Letter` et `window.XMS_LETTER.letterHtml(l, r) -> string` (même comportement qu'aujourd'hui ; `Letter` = `{schemaVersion:1, level, target:{jobTitle, company, ad?}, templateId, paragraphs: string[]}`).
- Produces: `window.XMS_LETTER.mount(ctx)`, même `ctx` que Task 5 plus `getL()`, `setL(l)`. Rend : `subTabs('espace-lettres')`, champs Poste visé, Entreprise, Texte de l'annonce (facultatif), Modèle de lettre, paragraphes modifiables ; boutons « Remplir avec mon CV » (désactivé si aucun CV), « Partir d’un exemple », « Télécharger en PDF », « Enregistrer » ; aperçu A4 à droite.
- `letterHtml` accepte `r` nul : coordonnées vides sans erreur.

- [ ] **Step 1: Write the failing tests**: `buildLetter` avec un CV d'exemple remplace `{poste}`, `{entreprise}`, `{qualites}` et ne laisse aucune accolade ; `letterHtml(l, null)` ne lève pas d'erreur ; une lettre ancienne (`templateId:'d1'`, 4 paragraphes) s'affiche avec ses 4 paragraphes ; un paragraphe contenant `<script>` est échappé.
- [ ] **Step 2: Run** `npm test` — Expected: FAIL.
- [ ] **Step 3: Implement** `letter.js` et le branchement pour la vue `espace-lettres`.
- [ ] **Step 4: Run** `npm test` — Expected: PASS.
- [ ] **Step 5: Commit** `git commit -m "Onglet Lettres dans l’espace de travail"`.

### Task 7: Exemples de CV et de lettres

**Files:**
- Create: `assets/js/examples.js`, `tests/examples.test.mjs`
- Modify: `assets/js/app.js` (retirer `CV_EXAMPLES`, `resumeForExample`, `beginExample`, `viewExamples`)

**Interfaces:**
- Produces: `window.XMS_EXAMPLES.CV` (les 6 exemples actuels, inchangés) et `window.XMS_EXAMPLES.LETTERS` : 6 objets `{ id, level, role, company, paragraphs: string[4] }`, 2 par niveau, `role` = libellé d'un métier existant dans `XMS_DATA.JOBS`, `company` fictive.
- Produces: `resumeFromExample(id) -> Resume` (ancien `resumeForExample`), `letterFromExample(id) -> Letter` (`templateId:'exemple-'+id`, `target:{jobTitle: role, company}`).
- Produces: `gallery(kind: 'cv'|'letter', level?: string) -> string` : filtres Tous/Débutant/Intermédiaire/Confirmé, vignettes, bouton `data-use-example="<id>"` « Utiliser cet exemple ».
- Branchement : le lien « Voir des exemples de CV » (Task 5) et « Partir d’un exemple » (Task 6) affichent la galerie dans l'onglet ; « Utiliser cet exemple » remplace le brouillon courant après confirmation intégrée à la page (pas de `confirm()`) si un brouillon existe.

- [ ] **Step 1: Write the failing tests**: 6 lettres, 2 par niveau ; chaque `role` existe dans `JOBS` (comparaison par libellé normalisé) ; aucun paragraphe ne contient `{` ; `letterFromExample` renvoie `schemaVersion:1` et 4 paragraphes ; `resumeFromExample('intermediaire-admin')` donne le même résultat que l'ancien `resumeForExample` ; `gallery('letter','confirme')` contient exactement 2 `data-use-example`.
- [ ] **Step 2: Run** `npm test` — Expected: FAIL.
- [ ] **Step 3: Implement** `examples.js` et rédiger les 6 lettres (ton professionnel, faits plausibles et génériques, aucune donnée réelle).
- [ ] **Step 4: Run** `npm test` — Expected: PASS.
- [ ] **Step 5: Commit** `git commit -m "Exemples de CV et de lettres dans l’espace de travail"`.

### Task 8: Branchement du routeur et nettoyage

**Files:**
- Modify: `assets/js/app.js` (`route`, `renderNav`, `onAuthStateChange`, suppression de `viewHome` et du code mort)

**Interfaces:**
- Consumes: `XMS_ROUTES.resolve`, `XMS_LAYOUT.header`, `XMS_VIEWS.publicPage`, `viewWorkspace`, `XMS_CV.mount`, `XMS_LETTER.mount`, `XMS_EXAMPLES`.

- [ ] **Step 1:** `route()` appelle `resolve(location.hash, !!user)` ; applique `redirect` (puis s'arrête, `hashchange` relance) ; mémorise `after` dans `afterLogin` et `sessionStorage['xms-auth-return']` ; rend l'en-tête via `XMS_LAYOUT.header` ; table des vues : `accueil→publicPage`, `espace→viewWorkspace`, `espace-cv→XMS_CV.mount`, `espace-lettres→XMS_LETTER.mount`, `bilan→viewCareerQuiz`, `entreprises→viewCompanies`, `compte→viewAccount`, vues de compte et légales inchangées.
- [ ] **Step 2:** Après connexion, destination par défaut `#espace` (au lieu de `#tableau`), `redirectTo` de l'inscription, du lien magique et de la récupération inchangés (`location.origin + location.pathname`).
- [ ] **Step 3:** Supprimer `viewHome`, les sections et styles de l'ancien accueil, `isAccountView` remplacé par `resolve`.
- [ ] **Step 4: Run** `npm test` — Expected: PASS ; `node --check` sur chaque fichier de `assets/js` — Expected: aucune sortie.
- [ ] **Step 5: Vérification manuelle locale** (`python -m http.server 8000`) : un brouillon `localStorage` d'avant la refonte (copier une valeur `xms.creat.draft` depuis la production) s'ouvre dans l'onglet CV.
- [ ] **Step 6: Commit** `git commit -m "Brancher le nouveau routeur et retirer l’ancien accueil"`.

### Task 9: Correction des fautes et typographie

**Files:**
- Modify: `assets/js/content.js`, tous les fichiers de `assets/js` modifiés, `index.html`
- Create: `tests/typo.test.mjs`

- [ ] **Step 1: Write the failing test** `typo.test.mjs` : sur les chaînes visibles de `content.js`, `public.js`, `layout.js`, `workspace.js`, `cv.js`, `letter.js`, `examples.js` (chaînes entre guillemets ou gabarits, hors attributs `class`, `href`, `id`, `data-*`) : aucun double espace, aucune espace avant `,` ou `.`, aucune apostrophe droite `'` entre deux lettres, `:` précédé de U+00A0, `; ! ?` précédés de U+202F.
- [ ] **Step 2: Run** `npm test` — Expected: FAIL (le contenu actuel utilise `'`).
- [ ] **Step 3: Corriger** : typographie (outil de remplacement relu à la main), puis relecture humaine de chaque texte pour l'orthographe, les accords et le sens.
- [ ] **Step 4: Run** `npm test` — Expected: PASS.
- [ ] **Step 5: Commit** `git commit -m "Corriger les fautes et harmoniser la typographie"`.

### Task 10: Vérification finale et livraison

- [ ] **Step 1:** Pousser la branche `refonte-espace-de-travail` et ouvrir la pull request.
- [ ] **Step 2:** Sur la version de test Netlify, parcourir en visiteur : page publique, tentative d'accès à `#espace-cv`, `#bilan`, `#assistant` → connexion. Expected : aucun contenu privé visible.
- [ ] **Step 3:** Connecté : vue d'ensemble ; nouveau CV de bout en bout, PDF, enregistrement ; lettre depuis le CV puis depuis un exemple ; réouverture d'un CV et d'une lettre d'avant la refonte ; Bilan ; Entreprises ; compte ; déconnexion. Expected : tout fonctionne, aucune erreur console, aucune violation CSP.
- [ ] **Step 4:** Contrôler 360, 768 et 1280 px. Expected : pas de défilement horizontal, aperçu sous le formulaire à 360 px.
- [ ] **Step 5:** Vérifier dans Supabase → Authentication → URL Configuration que `https://xms-creat.fr/**` est autorisé ; le signaler au porteur sinon.
- [ ] **Step 6:** Demander au porteur de fusionner la pull request.
