# Entreprises intégrées — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Afficher dans la page Entreprises la liste des employeurs d'un secteur et d'une zone, avec un bouton qui prépare la lettre de candidature spontanée.

**Architecture:** Nouveau script navigateur `assets/js/companies.js` (`window.XMS_COMPANIES`) : fonctions pures (codes d'activité, localisation, URL, mise en forme) + `search()` qui reçoit `fetch` en paramètre. `app.js` affiche les cartes. `letter.js` accepte une cible préremplie.

**Tech Stack:** JavaScript navigateur sans compilation, `node --test` + `tests/helpers/load.mjs`, API Recherche d'entreprises (`https://recherche-entreprises.api.gouv.fr/search`), API Géo (`https://geo.api.gouv.fr/communes`).

**Spec:** `docs/superpowers/specs/2026-12-03-entreprises-integrees-design.md`

## Global Constraints
- Interface en français, typographie vérifiée par `tests/typo.test.mjs` (espace insécable avant `:` `;` `?` `!` et dans « »). Ajouter `companies` à la liste `FILES` de ce test.
- Seulement des établissements actifs (`etat_administratif=A`) ayant au moins un salarié : `tranche_effectif_salarie=01,02,03,11,12,21,22,31,32,41,42,51,52,53`.
- `per_page=25`. Aucun appel réseau avant que la personne lance la recherche ; rien n'est enregistré.
- CSP `connect-src` : ajouter `https://recherche-entreprises.api.gouv.fr https://geo.api.gouv.fr`.
- Toute donnée venant de l'API est échappée (`esc`) avant insertion HTML.

## Review Focus
1. Ville introuvable ou mal orthographiée (« Lyonn ») → message « Ville introuvable… » et non une liste vide trompeuse — test Task 2.
2. API indisponible ou limite de débit (HTTP 429) → message clair + lien Google Maps de secours, la page reste utilisable — test Task 2.
3. Entreprise sans établissement dans la zone (`matching_etablissements` vide) → on affiche le siège, sans planter — test Task 1.
4. Métier saisi librement et inconnu (« fleuriste ») avec « Tous les secteurs » → recherche texte `q=fleuriste` — test Task 1.
5. Nom d'entreprise contenant `<` ou `&` → affiché tel quel, jamais interprété — test Task 3 (vérifié dans `cardHtml`).

---

### Task 1 : Fonctions pures de `companies.js`

**Files:** Create `assets/js/companies.js` · Create `tests/companies.test.mjs` · Modify `tests/typo.test.mjs` (ajouter `'companies'`)

**Interfaces — Produces :**
- `nafFor(sectorId: string, jobId?: string): string[]` — codes du métier s'il en a, sinon ceux du secteur, sinon `[]`. Secteurs : ceux de `COMPANY_SECTORS` dans `app.js` (`all, vente, restauration, care, btp, proprete, logistique, administratif, informatique`).
- `NAF_LABELS: Record<string,string>` — libellé court de chaque code utilisé.
- `parseLocation(text: string): {code_postal:string} | {departement:string} | {city:string} | null` — `/^\d{5}$/` → code postal ; `/^(\d{2}|2[AB]|97\d)$/i` → département (majuscules) ; texte non vide → ville ; vide → `null`. « Lyon 69003 » → code postal `69003` (un code à 5 chiffres présent dans le texte l'emporte).
- `buildSearchUrl({naf: string[], q?: string, place: object, page: number}): string`
- `toCards(json, place): Card[]` avec `Card = {siret, name, address, activity, size, sizeRank}` ; établissement choisi = premier de `matching_etablissements` dont le code postal / département / commune correspond à `place`, sinon le premier, sinon `siege`. Tri par `sizeRank` décroissant ; doublons de `siret` supprimés.
- `sizeLabel(code: string): string` — `01`→« 1 ou 2 salariés », `02`→« 3 à 5 salariés », `03`→« 6 à 9 salariés », `11`→« 10 à 19 salariés », `12`→« 20 à 49 salariés », `21`→« 50 à 99 salariés », `22`→« 100 à 199 salariés », `31`/`32`→« 200 à 499 salariés », `41` et plus →« 500 salariés et plus », autre → « Effectif non précisé ».

Codes d'activité (NAF) — secteurs :
- vente : 47.11B 47.11C 47.11D 47.11F 47.19A 47.19B 47.24Z 47.41Z 47.43Z 47.51Z 47.54Z 47.59A 47.59B 47.64Z 47.65Z 47.71Z 47.72A 47.75Z
- restauration : 56.10A 56.10B 56.10C 56.21Z 56.29A 56.29B 56.30Z 55.10Z
- care : 88.10A 88.10B 88.91A 88.91B 87.10A 87.10B 87.30A 86.10Z 86.90D
- btp : 41.20A 41.20B 43.21A 43.22A 43.22B 43.31Z 43.32A 43.34Z 43.39Z 43.99C 43.99D
- proprete : 81.21Z 81.22Z 81.29A 81.29B
- logistique : 52.10A 52.10B 52.29A 52.29B 49.41A 49.41B 53.20Z 46.90Z
- administratif : 69.10Z 69.20Z 70.22Z 78.10Z 78.20Z 82.11Z 82.19Z 68.31Z
- informatique : 62.01Z 62.02A 62.02B 62.03Z 62.09Z 63.11Z 63.12Z 95.11Z

Métiers (ids de `content.js`) qui précisent : electricien 43.21A · plombier 43.22A 43.22B · peintre 43.34Z · macon 41.20A 41.20B 43.99C · employe-restauration-rapide 56.10C · chauffeur-livreur 49.41A 49.41B 53.20Z 52.29A · cariste, preparateur-commandes, magasinier 52.10A 52.10B 52.29A 46.90Z · comptable 69.20Z · garde-enfants 88.91A 88.91B · aide-domicile, auxiliaire-vie 88.10A 88.10B · aide-soignant, ash, infirmier 86.10Z 87.10A 87.10B 87.30A · developpeur-web 62.01Z 62.02A 63.11Z 63.12Z · technicien-support 62.02B 62.03Z 62.09Z 95.11Z. Les autres métiers prennent les codes de leur famille (`vente`, `restauration`, `proprete`, `administratif`…).

- [ ] **Step 1 : Tests** (`loadScripts(['assets/js/companies.js'])`)
  - `nafFor('btp','electricien')` → `['43.21A']` ; `nafFor('btp')` contient `'43.21A'` et `'41.20A'` ; `nafFor('all','vendeur')` contient `'47.71Z'` ; `nafFor('all')` → `[]` ; chaque code renvoyé a une entrée dans `NAF_LABELS`.
  - `parseLocation('69003')` → `{code_postal:'69003'}` ; `('Lyon 69003')` → `{code_postal:'69003'}` ; `('2a')` → `{departement:'2A'}` ; `('974')` → `{departement:'974'}` ; `(' Bordeaux ')` → `{city:'Bordeaux'}` ; `('')` → `null`.
  - `buildSearchUrl({naf:['43.21A'],place:{code_postal:'69003'},page:2})` contient `activite_principale=43.21A`, `code_postal=69003`, `etat_administratif=A`, `per_page=25`, `page=2`, `tranche_effectif_salarie=01%2C02` ; avec `naf:[]` et `q:'fleuriste'` contient `q=fleuriste` et pas `activite_principale`.
  - `toCards` sur la fixture `tests/fixtures/entreprises.json` (3 résultats : un avec établissement dans `69003`, un sans `matching_etablissements`, un doublon du premier `siret`) → 2 cartes, triées par taille, la seconde utilise l'adresse du siège ; `sizeLabel('12')` → `'20 à 49 salariés'`.
- [ ] **Step 2 :** `npm test` → FAIL (fichier absent).
- [ ] **Step 3 :** Écrire la fixture et `companies.js`.
- [ ] **Step 4 :** `npm test` → PASS (tous, typographie comprise).
- [ ] **Step 5 :** Commit `feat: entreprises — codes d'activité, localisation, mise en forme`.

### Task 2 : Recherche `search()`

**Files:** Modify `assets/js/companies.js` · Modify `tests/companies.test.mjs`

**Interfaces — Consumes :** Task 1. **Produces :**
`search({sectorId, jobId, profession, location, page=1}, fetchFn): Promise<{cards: Card[], page: number, totalPages: number, total: number, placeLabel: string}>` ; rejette avec `Error` dont `.kind` vaut `'place-not-found'`, `'network'` ou `'empty-query'`.
- Ville → `GET https://geo.api.gouv.fr/communes?nom=<ville>&fields=nom,code,codesPostaux&boost=population&limit=1` ; résultat vide → `place-not-found` ; sinon `place = {code_commune: code}`, `placeLabel = nom`.
- `naf` vide et `profession` vide → `empty-query`. `naf` vide → `q = profession`.
- Réponse HTTP non OK (dont 429) ou exception de `fetchFn` → `network`.

- [ ] **Step 1 : Tests** (avec un `fetchFn` factice qui enregistre les URL) : ville « Lyon » → 1er appel vers `geo.api.gouv.fr`, 2e URL contient `code_commune=69123` ; « Lyonn » sans résultat → rejet `place-not-found` ; réponse `{ok:false,status:429}` → rejet `network` ; `fetchFn` qui lève → rejet `network` ; `{sectorId:'all',profession:'',location:'69003'}` → rejet `empty-query` ; résultat OK → `totalPages` et `total` repris de `total_pages` / `total_results`.
- [ ] **Step 2 :** FAIL → **Step 3 :** implémenter → **Step 4 :** PASS.
- [ ] **Step 5 :** Commit `feat: entreprises — recherche via l'annuaire public`.

### Task 3 : Page, lettre préremplie, CSP, confidentialité

**Files:** Modify `assets/js/app.js` (`viewCompanies`, texte Confidentialité), `assets/js/companies.js` (`cardHtml`), `assets/js/letter.js`, `index.html` (script `companies.js` avant `app.js`), `netlify.toml` (CSP), `assets/css/app.css` · Test `tests/companies.test.mjs`, `tests/letter.test.mjs`

**Interfaces — Consumes :** Task 2. **Produces :**
- `cardHtml(card: Card, esc): string` dans `XMS_COMPANIES` — nom, adresse, activité · taille, bouton `data-letter="<siret>"` « Écrire ma lettre pour cette entreprise », lien « Plan ↗ » vers `https://www.openstreetmap.org/search?query=<adresse encodée>` (`target="_blank" rel="noopener noreferrer"`).
- `XMS_LETTER.startFor({jobTitle: string, company: string})` — au prochain `mount`, crée une **nouvelle** lettre (comme quand `L` est vide, à partir du CV s'il existe) avec `target.jobTitle` et `target.company` remplis, et ouvre le mode `edit`. `app.js` met `L=null` avant d'appeler `startFor` puis `location.hash='#espace-lettres'`.

Comportement de la page : en-tête « N entreprises trouvées · <secteur ou métier> · <lieu> », cartes, bouton « Voir plus » si `page < totalPages` (ajoute à la liste). Pendant la recherche : « Recherche en cours… » dans la zone `aria-live`. Erreurs : `place-not-found` → « Ville introuvable. Vérifiez l'orthographe ou indiquez un code postal. » ; `network` → « Le service de recherche ne répond pas pour le moment. » + lien Google Maps (requête actuelle) ; `empty-query` → « Choisissez un secteur ou indiquez un métier. » ; 0 résultat → « Aucune entreprise avec salariés trouvée ici. Essayez une zone plus large (département) ou un autre secteur. ». Le champ Métier n'est plus `required`. Mention sous le formulaire : « Source : annuaire public des entreprises (État). Seules les entreprises ayant des salariés sont affichées. »

Confidentialité : remplacer le paragraphe Google par « La recherche d'entreprises interroge l'annuaire public des entreprises de l'État (recherche-entreprises.api.gouv.fr) et, pour une ville, l'API Géo (geo.api.gouv.fr). Seuls le secteur, le métier et le lieu saisis leur sont transmis. XMS.CREAT ne les enregistre pas. »

- [ ] **Step 1 : Tests** — `cardHtml({name:'A<b>&C', …}, esc)` contient `A&lt;b&gt;&amp;C` et `data-letter=` ; `letter.test.mjs` : après `startFor({jobTitle:'Électricien', company:'ELEC 69'})` puis `mount`, la lettre a `target.company === 'ELEC 69'` et un paragraphe contenant « ELEC 69 ».
- [ ] **Step 2 :** FAIL → **Step 3 :** implémenter (page, CSS des cartes cohérent avec `.card`, lisible à 360 px).
- [ ] **Step 4 :** `npm test` → PASS ; `npm run test:browser` → PASS si Playwright disponible.
- [ ] **Step 5 :** Vérifier dans un navigateur (aperçu Netlify de la PR) : recherche « Bâtiment / Électricien / Lyon » → cartes ; clic « Écrire ma lettre » → onglet Lettres prérempli.
- [ ] **Step 6 :** Commit `feat: entreprises affichées dans la page et lettre préremplie`.
