# XMS.CREAT — Espace administrateur — Conception

Date : 2026-12-03 · Statut : à valider · Dépend de : PR #8 (pages SEO) et PR #9 (corrections sécurité)

## 1. Intention

Anthony gère seul XMS.CREAT. Il doit pouvoir, sans passer par Supabase, GitHub ou un développeur :
1. **gérer les membres** : voir qui est inscrit, avec quelle offre, ce qu'ils ont acheté, et agir sur un compte ;
2. **gérer le SEO** : modifier les textes des pages publiques (métiers, secteurs, bilan, guides), ajouter ou retirer un guide, et publier.

Un seul administrateur : le compte `admintech@xms-creat.fr`, qui porte déjà `app_metadata.role = "admin"` dans Supabase. Il n'y a pas de rôle « gestionnaire » ni de droits partiels : Anthony l'a écarté.

## 2. Objectifs, non-objectifs, anti-objectifs

**Objectifs**
- Une page `#admin` dans l'application, visible et utilisable seulement par un compte admin.
- **Membres** :
  - liste avec recherche (e-mail ou prénom) ;
  - fiche détaillée de chaque membre ;
  - actions : offrir ou prolonger un pass, marquer une commande remboursée, bloquer ou débloquer, supprimer un compte.
- **SEO** :
  - formulaires pour tous les textes de `seo/*.json` ;
  - ajout, retrait et réorganisation des guides ;
  - aperçu de la page avant publication ;
  - publication en un clic ;
  - historique et retour à une version précédente.
- Journal des actions d'administration.

**Non-objectifs**
- Lire le contenu des CV et des lettres : ce sont des données personnelles, inutiles pour gérer un compte.
- Rembourser à travers SumUp : Anthony rembourse dans SumUp, puis le note dans l'admin.
- Ajouter un **nouveau métier** depuis l'admin : un métier dépend aussi des données de l'application (`content.js`) et des codes France Travail. Cela reste un changement de code.
- Tableau de bord de chiffres (ventes, inscriptions) : peut venir plus tard.
- Plusieurs administrateurs, ou rôles avec droits partiels.

**Anti-objectifs (échec même si « ça marche »)**
- Une seule route admin joignable ou une seule donnée admin lisible par un compte non admin.
- Une publication SEO qui casse le site en ligne.
- Une modification SEO perdue en silence parce que le fichier a changé entre-temps.
- Une suppression ou un blocage déclenché par erreur, ou sur le propre compte d'Anthony.
- Des clés secrètes (Supabase, GitHub) qui arrivent dans le navigateur.

## 3. Approches (partie SEO)

- **A. Publier dans GitHub — retenue.** L'admin enregistre le fichier modifié (`seo/*.json`) dans le dépôt avec l'API GitHub. Netlify refabrique et publie le site. Avantages :
  - une seule source de vérité : les fichiers, déjà utilisés par `build-seo.mjs` ;
  - un historique et un retour arrière gratuits ;
  - les garde-fous existants : si un texte casse une page, la fabrication échoue et la version en ligne reste en place.
  
  Coût : une clé GitHub à stocker dans Netlify, et 1 à 2 minutes avant la mise en ligne.
- **B. Textes dans Supabase.** Une table de textes, plus un déclenchement de la fabrication à chaque enregistrement. Il y aurait deux sources (base et fichiers), et ni historique ni retour arrière simples. Écartée.
- **C. Outil tout fait (Decap CMS).** Un éditeur séparé, peu intégré à l'admin, qui demande sa propre connexion GitHub. Écartée.

Choix fait par Claude, avec délégation d'Anthony.

## 4. Sécurité

- **Toutes les données et actions admin passent par une fonction Netlify `admin`** (chemins `/api/admin/…`), avec la clé secrète Supabase et le jeton GitHub côté serveur. Le navigateur ne reçoit jamais ces clés.
- **Contrôle à chaque requête :** la session Supabase est vérifiée, puis `app_metadata.role === 'admin'`. Ce champ n'est modifiable que par le serveur Supabase, jamais par la personne elle-même. Sinon : réponse 403, sans aucune donnée. `getUser` renvoie désormais aussi le rôle.
- **Requêtes qui modifient quelque chose** (POST, DELETE) : même contrôle d'origine que le paiement.
- **Pas d'action sur soi-même :** l'admin ne peut ni se bloquer ni se supprimer.
- **Garde-fous dans l'interface :** suppression confirmée en retapant l'e-mail du membre ; blocage confirmé par une fenêtre de confirmation.
- **Journal :** table `admin_actions` (id, admin_id, action, target_user_id, détails JSON, date), écrite par le serveur pour chaque action. Lecture réservée au serveur.
- **Côté navigateur :** le lien « Admin » n'apparaît que pour un compte admin. Mais la vraie protection est le serveur : un non-admin qui tape `#admin` voit « Accès réservé ».

## 5. Membres

### 5.1 Données

Une fonction SQL `admin_members(q text, lim int, off int)`, `security definer`, exécutable **seulement par `service_role`**. Elle lit `auth.users` (e-mail, date d'inscription, dernière connexion, blocage) jointe à `profiles` (prénom), et ajoute :
- l'offre en cours et sa date de fin (même règle que `current_plan`) ;
- le nombre de CV, de lettres et d'utilisations de l'IA.

Tri : inscrits les plus récents d'abord. Le total est renvoyé pour la pagination. La recherche porte sur l'e-mail ou le prénom, sans tenir compte des majuscules.

### 5.2 Routes

| Route | Effet |
|---|---|
| `GET /api/admin/membres?q=&page=` | 50 membres par page + total |
| `GET /api/admin/membres/:id` | fiche : identité, offre, commandes (toutes), pass (tous), compteurs, bloqué ou non |
| `POST /api/admin/membres/:id/pass` `{offer, days}` | crée un pass sans commande (`order_id` vide), placé avec `passWindow` (même règle que l'achat). `days` entre 1 et 365, 30 par défaut |
| `POST /api/admin/commandes/:id/rembourser` | commande PAID → REFUNDED ; supprime le pass lié à cette commande. Refusé si la commande n'est pas PAID |
| `POST /api/admin/membres/:id/bloquer` `{blocked}` | Auth admin Supabase : `ban_duration` = `876000h` pour bloquer, `none` pour débloquer. Un compte bloqué ne peut plus se connecter ni prolonger sa session (une session en cours dure au plus une heure) |
| `DELETE /api/admin/membres/:id` | Auth admin Supabase : suppression de l'utilisateur. CV, lettres, pass, usage IA et candidatures partent en cascade ; les commandes restent pour la comptabilité, avec `user_id` vide |

Chaque action réussie écrit une ligne dans `admin_actions`.

### 5.3 Écran

```
Admin   [Membres] [Pages SEO]
┌─────────────────────────────────────────────────────────────┐
│ Rechercher : [ e-mail ou prénom        ]      1 284 membres │
│ E-mail            Prénom  Inscrit    Offre        CV Let IA │
│ lea@…             Léa     02/12/26   Pro → 01/01   3  2  14 │
│ …                                                          │
│ ‹ Précédent   page 1 / 26   Suivant ›                       │
└─────────────────────────────────────────────────────────────┘
Fiche : identité · offre · [Offrir un pass ▾] [Bloquer] [Supprimer]
Commandes : date · offre · montant · statut · [Marquer remboursée]
Pass : offre · début · fin · origine (achat / offert)
```

## 6. Pages SEO

### 6.1 Routes

| Route | Effet |
|---|---|
| `GET /api/admin/seo` | contenu actuel des 4 fichiers `seo/*.json` lus sur GitHub (branche `main`), avec leur `sha` |
| `POST /api/admin/seo/apercu` `{file, content, path}` | fabrique en mémoire la page `path` avec le brouillon, et renvoie son HTML ou l'erreur de vérification |
| `POST /api/admin/seo/publier` `{file, content, sha}` | vérifie le site complet avec le brouillon (`buildSite` + `checkSite`), puis enregistre le fichier sur GitHub avec le `sha` connu |
| `GET /api/admin/seo/historique?file=` | 20 dernières versions du fichier (date, message) |
| `POST /api/admin/seo/restaurer` `{file, commit, sha}` | republie le contenu d'une version précédente, avec la même vérification |

- **Vérification serveur :** la fonction lit `assets/js/content.js` sur GitHub et exécute la même bibliothèque que la fabrication (`scripts/seo/*.mjs`, regroupée dans la fonction par esbuild). Un brouillon qui ferait échouer la fabrication est refusé avant d'être enregistré, avec le message de `checkSite`. Le site en ligne ne casse donc jamais.
- **Conflit :** si le fichier a changé depuis son ouverture, GitHub refuse l'écriture (`sha` différent) et l'admin affiche « Ce texte a été modifié entre-temps : rechargez la page ». Rien n'est écrasé.
- **Message d'enregistrement :** « SEO : <fichier> modifié depuis l'admin ». Netlify publie automatiquement la branche `main`.
- **Configuration Netlify :** `GITHUB_TOKEN`, un jeton « fine-grained » limité au dépôt XMS.CREAT avec l'accès *Contents : read and write*, et rien d'autre. Dépôt `admincarpodiem-creator/XMS.CREAT` et branche `main` fixés dans le code.

### 6.2 Écran

- Onglets : **Métiers** (liste des 31 métiers, puis formulaire), **Secteurs**, **Bilan**, **Guides**.
- **Métier :** intro CV, profil d'exemple, 3 conseils, prénom et ville de l'exemple, intro lettre, ce que veut le recruteur, variante expérimentée. Compteur de caractères sur chaque champ.
- **Guide :** titre (60 caractères au plus), description (155 au plus), intro, sections (titre + paragraphes) qu'on peut ajouter, retirer ou déplacer. Une ligne d'aide rappelle la syntaxe des liens `[texte](/cv/vendeur/)`. Bouton « Nouveau guide » (l'adresse est tirée du titre et modifiable) ; bouton « Retirer ce guide ».
- **Boutons :** « Aperçu » ouvre la page dans un cadre isolé (`iframe` avec `sandbox` et `srcdoc`) ; « Publier » enregistre ; « Historique » liste les versions avec « Restaurer ».
- **Après publication :** « Publié. La page sera en ligne dans 1 à 2 minutes. »

## 7. Changements dans l'existant

- `netlify/lib/server.mjs` : `getUser` renvoie `role` (lu dans `app_metadata`).
- Migration `0005_admin.sql` :
  - table `admin_actions` (RLS active, aucun droit pour `anon` ni `authenticated`) ;
  - fonctions `admin_members` et `admin_member(uid)`, réservées à `service_role`.
- `routes.js` : `admin` ajouté aux pages privées. `layout.js` : lien « Admin » dans le menu si le compte est admin (lu dans `user.app_metadata.role`).
- Nouveaux fichiers : `assets/js/admin.js` (vues), `netlify/functions/admin.mts`, `netlify/lib/admin.mjs` (logique testable), `netlify/lib/github.mjs` (lecture, écriture, historique).

## 8. Tests

- **Serveur (`npm test`)**, avec de faux Supabase et GitHub en mémoire, comme `server.test.mjs` :
  - non connecté → 401 ; connecté non admin → 403 sur chaque route, sans données ;
  - offrir un pass : période correcte, `order_id` vide, action journalisée ;
  - rembourser : PAID → REFUNDED et pass supprimé ; refus si la commande n'est pas PAID ;
  - bloquer, débloquer et supprimer appellent l'API Auth admin ; refus sur son propre compte ;
  - publier : brouillon invalide → refusé sans écriture GitHub ; `sha` périmé → conflit signalé ; brouillon valide → écriture avec le bon `sha` ;
  - restaurer : passe par la même vérification.
- **Base de données :** vérifier en SQL, une fois la migration appliquée, que `authenticated` et `anon` ne peuvent ni exécuter `admin_members` ni lire `admin_actions`.
- **Navigateur :** un non-admin sur `#admin` voit « Accès réservé » ; un admin voit la liste.

## 9. Laissé au constructeur

- Mise en page détaillée des écrans, dans le style de l'espace client existant.
- Libellés exacts des messages.
- Pagination : 50 membres par page.
- Aperçu : si la CSP du site bloque le cadre `srcdoc`, ouvrir l'aperçu dans un nouvel onglet ; ne jamais assouplir la CSP pour ça.

## 10. Avant la mise en service (Anthony)

1. Fusionner les PR #8 et #9.
2. Créer le jeton GitHub (guide pas à pas fourni) et l'ajouter dans Netlify sous `GITHUB_TOKEN`.
3. Appliquer la migration `0005` : Claude peut le faire par le connecteur Supabase, après accord.
