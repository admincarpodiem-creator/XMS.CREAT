# XMS.CREAT — Onglet « SEO & Trafic » dans l'admin — Conception (courte)

Date : 2026-12-03 · Statut : validée par Anthony (« oui »), sur le modèle de l'écran « SEO & Trafic du site » d'AdsMarket (capture du 3 décembre).

## Intention
Anthony veut voir dans son admin combien de pages sont vues, comment ça évolue, quelles pages marchent et d'où viennent les visiteurs, **sans tags Google**. Il ne veut ni bandeau cookies ni renier la promesse « aucun traceur publicitaire ».

## Approches
- **A. Mesure maison anonyme — retenue.** Un petit script envoie un signal au serveur XMS.CREAT à chaque page vue. On enregistre seulement la page, le jour (heure de Paris) et la source d'arrivée, dans Supabase. Pas de cookie, pas d'IP, pas de lien avec un compte : c'est une mesure d'audience pour le seul usage de l'éditeur, donc sans consentement.
- B. Google Analytics : demande un bandeau de consentement et oblige à changer la politique de confidentialité. Écartée.
- C. Netlify Analytics : payant, et ses chiffres ne s'affichent pas dans l'admin. Écartée.

## Ce qui est construit
- **Table `page_views`** : `id`, `day` (date, Paris), `path`, `source`, `created_at`. RLS active, aucun droit pour `anon` ni `authenticated`.
- **Fonction `admin_traffic(days int)`** : renvoie un JSON `{ total, previous, daily: [{day, views}], pages: [{path, views}] (10), sources: [{source, views}] }`. `security definer`, réservée à `service_role`. `days` vaut 7 ou 30 ; `daily` contient chaque jour de la période, y compris ceux à zéro.
- **Fonction Netlify `/api/v` (POST)** : corps `{ p, r }`.
  - Pages ignorées : robots (user-agent), `p` invalide (plus de 200 caractères, ou ne commençant ni par `/` ni par `#`), pages admin.
  - Chemin normalisé : `#offres` → `/#offres`, requête et ancre retirées pour les pages statiques.
  - Source : vide → « Accès direct » ; Google, Bing, DuckDuckGo, Qwant, Ecosia → leur nom ; Facebook, Instagram, TikTok, LinkedIn, X, YouTube → « Réseaux sociaux » ; même site → « interne » (comptée en pages vues, absente du classement des sources) ; sinon → le nom de domaine du site d'origine.
  - Réponse 204, toujours, même en cas de refus.
- **Script `assets/js/stats.js`** : chargé par `index.html` et par les pages SEO. Il envoie un `sendBeacon` au chargement et à chaque changement d'écran (`hashchange`), et ne fait rien si le navigateur demande « Do Not Track ».
- **Admin** : onglet « SEO & Trafic » (`GET /api/admin/trafic?jours=7|30`).
  - Boutons 7 jours / 30 jours et Actualiser.
  - Cartes Pages vues, Période précédente, Évolution (% ; « — » si la période précédente vaut 0).
  - Barres « Évolution quotidienne » (heure de Paris), listes « Pages les plus consultées » et « Sources d'arrivée ».
- **Confidentialité** : ajout d'une phrase sur le comptage anonyme des pages vues, sans cookie ni adresse IP.

## Non-objectifs
Visiteurs uniques (il faudrait un identifiant), temps passé, suivi des conversions, export.

## Limites acceptées
N'importe qui peut envoyer de faux signaux. L'effet se limite à gonfler les chiffres : aucune donnée n'est lue et aucune action n'est déclenchée.
