# Espace administrateur — Plan de réalisation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal :** une page `#admin`, réservée à l'administrateur, pour gérer les membres (liste, fiche, pass offert, remboursement, blocage, suppression) et modifier puis publier les textes SEO (`seo/*.json`) dans GitHub.

**Architecture :** une fonction Netlify `admin.mts` (routes `/api/admin/…`) délègue à une bibliothèque testable `netlify/lib/admin.mjs`, qui couvre les membres et le SEO, et à `netlify/lib/github.mjs`. Les données des membres viennent de fonctions SQL réservées à `service_role` (migration `0005`). Le SEO réutilise `scripts/seo/*.mjs` pour vérifier un brouillon avant de l'écrire sur GitHub. L'écran est `assets/js/admin.js`.

**Tech Stack :** Node 22, Netlify Functions (esbuild), Supabase (REST + Auth admin), API GitHub Contents/Commits, JavaScript navigateur sans framework.

**Spec :** `docs/superpowers/specs/2026-12-03-espace-admin-design.md`

## Global Constraints

- Admin = `app_metadata.role === 'admin'`, lu par le serveur à chaque requête ; sinon 401 (pas de session) ou 403 (pas admin), sans aucune donnée.
- POST et DELETE : en-tête `Origin` égal à l'origine du site, sinon 403.
- Aucune clé secrète (`SUPABASE_SECRET_KEY`, `GITHUB_TOKEN`) dans le navigateur.
- Jamais de contenu de CV ou de lettre dans une réponse admin.
- L'admin ne peut ni se bloquer ni se supprimer (400).
- Chaque action réussie écrit une ligne dans `admin_actions`.
- Pass offert : `days` entier de 1 à 365 (30 par défaut), placé avec `passWindow`, `order_id` vide.
- Blocage : `ban_duration` `876000h` pour bloquer, `none` pour débloquer.
- GitHub : dépôt `admincarpodiem-creator/XMS.CREAT`, branche `main`, fichiers autorisés exactement `seo/metiers.json`, `seo/familles.json`, `seo/guides.json`, `seo/bilan.json`. Message de commit : `SEO : <fichier> modifié depuis l'admin` (restauration : `SEO : <fichier> restauré (<sha7>)`).
- Membres : 50 par page.

## Review Focus

1. Un membre supprimé ou inconnu ouvert depuis la liste : réponse 404 claire, jamais une erreur 500 (test Task 2).
2. Un brouillon SEO avec un JSON mal formé ou un champ manquant : publication refusée avec le message de vérification, sans écriture GitHub (test Task 3).
3. Une commande remboursée deux fois (double clic) : la seconde répond 409 sans rien casser (test Task 2).
4. Une recherche contenant `%`, `,` ou des parenthèses : elle passe en paramètre SQL, jamais concaténée dans l'URL REST (test Task 2).
5. Un jeton GitHub absent dans Netlify : la partie SEO affiche « Publication non configurée », la partie Membres fonctionne quand même (test Task 3).

---

### Task 1 : Base de données et contrôle d'accès admin

**Files :**
- Create : `supabase/migrations/0005_admin.sql`, `netlify/lib/admin.mjs`
- Modify : `netlify/lib/server.mjs` (`getUser` renvoie `role`)
- Test : `tests/admin.test.mjs`

**Interfaces (Produces) :**
- SQL :
  - `admin_actions(id bigint identity, admin_id uuid, action text, target_user_id uuid, details jsonb, created_at timestamptz default now())`, RLS active, aucun droit `anon`/`authenticated` ;
  - `admin_members(q text, lim int, off int) returns table(id, email, first_name, created_at, last_sign_in_at, banned_until, offer, ends_at, resumes int, letters int, ai int, total bigint)` ;
  - `admin_member(uid uuid)` : une ligne, mêmes colonnes sans `total`.
  
  Les deux fonctions sont `security definer`, `search_path=''`, avec `EXECUTE` révoqué pour public, anon et authenticated, et accordé à `service_role`.
- `getUser(req) → { id, email, role } | null`, avec `role = u.app_metadata?.role ?? null`.
- `adminGate(server, req) → { ok: true, admin } | { ok: false, status: 401|403, body }` dans `admin.mjs`.
- `logAction(server, adminId, action, targetUserId, details) → Promise<void>`.

- [ ] **Step 1 : Tests.**
  - `'gate : sans session → 401'` ;
  - `'gate : session non admin → 403 sans données'` (le corps vaut `{ error: 'Accès réservé.' }`) ;
  - `'gate : admin → ok'` ;
  - `'getUser renvoie le rôle'`.
- [ ] **Step 2 : Vérifier l'échec.** `npm test` échoue : module manquant.
- [ ] **Step 3 : Implémenter.** Migration (suivre le style de 0004), `getUser`, `adminGate`, `logAction` (POST `admin_actions`, `prefer: return=minimal`).
- [ ] **Step 4 : Vérifier.** `npm test` passe.
- [ ] **Step 5 : Commit.** `feat(admin): accès réservé et journal des actions`

### Task 2 : Membres (service)

**Files :** Modify `netlify/lib/admin.mjs` ; Test `tests/admin.test.mjs`

**Interfaces (Produces), toutes `(server, admin, …) → { status, body }` :**
- `listMembers(server, q: string, page: number)` → `{ members, total, page, pageSize: 50 }`, via `rpc/admin_members` avec `{ q, lim: 50, off }` dans le corps.
- `getMember(server, id)` → `{ member, orders, passes }` ; 404 si `admin_member` ne renvoie rien. Lit `orders?select=id,offer,amount_cents,status,created_at,paid_at&user_id=eq.<id>` et `passes?select=id,offer,starts_at,ends_at,order_id&user_id=eq.<id>`. `id` validé comme UUID, sinon 400.
- `givePass(server, admin, id, offer, days)` → 201 `{ pass }`. 400 si `!isOffer(offer)` ou si `days` est hors de 1 à 365. 404 si le membre est inconnu.
- `refundOrder(server, admin, orderId)` → 200. Passe la commande en REFUNDED avec le filtre `status=eq.PAID` ; 409 si aucune ligne n'a changé ; ensuite DELETE `passes?order_id=eq.<id>`.
- `setBlocked(server, admin, id, blocked: boolean)` → 200 : PUT `/auth/v1/admin/users/<id>` `{ ban_duration }`. 400 si `id === admin.id`.
- `deleteMember(server, admin, id)` → 200 : DELETE `/auth/v1/admin/users/<id>`. 400 si `id === admin.id`.
- `server.authAdmin(path, { method, body })` : nouvelle fonction dans `server.mjs`. Elle appelle `${SUPABASE_URL}/auth/v1/admin/${path}` avec `apikey` et `Authorization: Bearer` = clé secrète.

- [ ] **Step 1 : Tests** (faux fetch en mémoire, comme `server.test.mjs`).
  - `'liste : recherche passée au RPC, page 2 → off 50'` : le corps du POST `rpc/admin_members` vaut `{ q: "a%b,(c)", lim: 50, off: 50 }`, et l'URL ne contient pas la recherche.
  - `'fiche : membre inconnu → 404'`.
  - `'fiche : id invalide → 400'`.
  - `'pass offert : 30 jours par défaut, sans commande, journalisé'`.
  - `'pass offert : offre ou durée invalide → 400'`.
  - `'remboursement : PAID → REFUNDED et pass supprimé'`.
  - `'remboursement deux fois → 409'`.
  - `'blocage : ban_duration 876000h puis none ; journalisé'`.
  - `'ni blocage ni suppression de soi-même → 400'`.
  - `'suppression : appel Auth admin DELETE ; journalisé'`.
- [ ] **Step 2 : Vérifier l'échec.**
- [ ] **Step 3 : Implémenter.**
- [ ] **Step 4 : Vérifier.** `npm test` passe.
- [ ] **Step 5 : Commit.** `feat(admin): gestion des membres côté serveur`

### Task 3 : Pages SEO (GitHub et vérification)

**Files :**
- Create : `netlify/lib/github.mjs`
- Modify : `netlify/lib/admin.mjs`, `scripts/seo/lib.mjs` (ajouter `siteDataFromSource(src: string)`, utilisée par `loadSiteData`)
- Test : `tests/admin.test.mjs`

**Interfaces (Produces) :**
- `makeGitHub({ fetch, token }) → { read(path) → { content: string, sha }, write(path, content, sha, message) → { sha }, history(path) → [{ sha, date, message }], readAt(path, commitSha) → string }`, via l'API Contents/Commits avec `ref=main`. Une écriture refusée pour `sha` périmé (409 ou 422) lève une erreur avec `code: 'conflict'`.
- `SEO_FILES = ['seo/metiers.json', 'seo/familles.json', 'seo/guides.json', 'seo/bilan.json']`.
- `seoState(gh)` → `{ files: { [path]: { data, sha } } }`.
- `checkDraft(gh, file, content: string)` → `{ ok: true, pages } | { ok: false, error }`. Il valide le JSON, lit `assets/js/content.js` et les autres fichiers sur GitHub, puis lance `buildSite` + `checkSite`. Il importe `scripts/seo/cv.mjs`, `lettre.mjs`, `entreprises.mjs` et `guides.mjs` pour remplir `builders`.
- `previewPage(gh, file, content, path)` → `{ html } | { error }`, avec `renderPage(page, 'https://xms-creat.fr')`.
- `publishSeo(server, gh, admin, file, content, sha)` → 200 `{ sha }` ; 400 si le fichier n'est pas autorisé ou si `checkDraft` échoue (sans écriture) ; 409 en cas de conflit. Action journalisée.
- `restoreSeo(server, gh, admin, file, commit, sha)` : lit `readAt`, puis suit le même chemin que `publishSeo`.
- Sans `GITHUB_TOKEN`, la fonction répond 503 `{ error: 'Publication non configurée.' }` sur les routes SEO seulement.

- [ ] **Step 1 : Tests** (faux GitHub en mémoire, qui garde un `sha` par fichier).
  - `'état SEO : 4 fichiers lus avec leur sha'`.
  - `'publication valide : écrite avec le sha connu et le bon message'`.
  - `'JSON mal formé → 400 sans écriture'`.
  - `'champ manquant (cvIntro de vendeur vide) → 400 avec le nom du métier, sans écriture'`.
  - `'fichier non autorisé (assets/js/app.js) → 400'`.
  - `'sha périmé → 409'`.
  - `'restauration : contenu de la version choisie, vérifié puis écrit'`.
  - `'aperçu : HTML de /cv/vendeur/ avec le texte du brouillon'`.
  - `'sans jeton GitHub : SEO 503, membres toujours disponibles'`. Ce test vise la fonction de routage `route(req, deps)` de la Task 4 ; il est écrit ici et doit passer à la Task 4.
- [ ] **Step 2 : Vérifier l'échec.**
- [ ] **Step 3 : Implémenter.**
- [ ] **Step 4 : Vérifier.** `npm test` passe, sauf le dernier test, attendu à la Task 4.
- [ ] **Step 5 : Commit.** `feat(admin): publication des textes SEO via GitHub`

### Task 4 : Fonction Netlify `admin`

**Files :** Create `netlify/functions/admin.mts`, `netlify/lib/admin-routes.mjs` ; Test `tests/admin.test.mjs`

**Interfaces :**
- `route(req, { server, gh | null }) → Promise<Response>` dans `admin-routes.mjs` : `adminGate`, contrôle d'origine sur POST et DELETE, puis répartition selon la table du spec (§ 5.2 et § 6.1). 404 pour un chemin inconnu.
- `admin.mts` : `makeServer()` ; `gh = token ? makeGitHub({ fetch, token }) : null` ; `export const config = { path: '/api/admin/*' }`.

- [ ] **Step 1 : Tests.**
  - `'route : non admin → 403 sur /api/admin/membres'` ;
  - `'route : POST sans bonne origine → 403'` ;
  - `'route : chemin inconnu → 404'` ;
  - le test « sans jeton » de la Task 3.
- [ ] **Step 2 : Vérifier l'échec.**
- [ ] **Step 3 : Implémenter.** Vérifier ensuite la compilation avec `npx esbuild netlify/functions/admin.mts --bundle --platform=node --format=esm --outdir=/tmp/esb`.
- [ ] **Step 4 : Vérifier.** `npm test` passe, et esbuild sort sans erreur.
- [ ] **Step 5 : Commit.** `feat(admin): fonction Netlify /api/admin`

### Task 5 : Écran d'administration

**Files :**
- Create : `assets/js/admin.js` (`window.XMS_ADMIN = { mount(app, { getToken, esc }) }`)
- Modify : `assets/js/routes.js` (`admin` dans `PRIVATE`) ; `assets/js/layout.js` (`header({ loggedIn, current, isAdmin })` ajoute `link('#admin', 'Admin', current === 'admin')`) ; `assets/js/app.js` (vue `admin`, `isAdmin = user?.app_metadata?.role === 'admin'`) ; `index.html` (script `admin.js` avant `app.js`) ; `assets/css/app.css` (styles admin)
- Test : `tests/layout.test.mjs`, `tests/routes.test.mjs`, `tests/admin-view.test.mjs`

- [ ] **Step 1 : Tests.**
  - `'menu : lien Admin seulement pour un admin'` ;
  - `'#admin réservé aux comptes'` ;
  - `admin-view.test.mjs`, qui charge `admin.js` avec un faux `fetch` et un faux DOM minimal (en reprenant `loadScripts`, ou en testant des fonctions pures exportées) :
    - `'rendu liste : e-mail échappé, offre et compteurs'` (ex. `<b>@x` → `&lt;b&gt;@x`) ;
    - `'rendu 403 : Accès réservé'`.
- [ ] **Step 2 : Vérifier l'échec.**
- [ ] **Step 3 : Implémenter les écrans du spec (§ 5.3 et § 6.2).**
  - Onglets Membres et Pages SEO.
  - Suppression confirmée en retapant l'e-mail du membre ; blocage confirmé par une fenêtre de confirmation.
  - Formulaires SEO : un champ par propriété, compteurs de caractères, éditeur de guides (sections ajoutées, retirées, déplacées).
  - Aperçu dans un `iframe sandbox srcdoc`.
  - Messages : « Publié. La page sera en ligne dans 1 à 2 minutes. », « Ce texte a été modifié entre-temps : rechargez la page ».
- [ ] **Step 4 : Vérifier.** `npm test` passe.
- [ ] **Step 5 : Commit.** `feat(admin): écran d’administration`

### Task 6 : Mise en service

- [ ] **Step 1 : Pousser `espace-admin` et ouvrir la PR.** Indiquer qu'elle dépend des PR #8 et #9 et qu'elle les contient. Donner le guide du jeton GitHub (fine-grained, dépôt XMS.CREAT seul, *Contents : read and write*) à ajouter dans Netlify sous `GITHUB_TOKEN`.
- [ ] **Step 2 : Migration `0005`.** L'appliquer par le connecteur Supabase **seulement après l'accord d'Anthony**. Vérifier ensuite en SQL que `anon` et `authenticated` n'ont pas `EXECUTE` sur `admin_members` ni de droit sur `admin_actions`.
