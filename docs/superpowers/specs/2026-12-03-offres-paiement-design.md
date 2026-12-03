# Offres et paiement — conception

Date : 2026-12-03 · Statut : à valider par Anthony

## Intention
XMS.CREAT doit devenir rentable sans copier les concurrents (essai à 1-3 € qui bascule en abonnement à 20-30 €/mois). L'argument : **l'essentiel est gratuit, les options coûtent moins qu'un café, paiement unique, aucun renouvellement**. Tout doit être en place avant l'ouverture des ventes, qui attend le nouveau SIRET et la mise à jour du compte SumUp.

## Objectifs
- Trois offres : **Essentiel** (gratuit), **Plus** (2,90 € TTC, pass 30 jours), **Pro** (5,90 € TTC, pass 30 jours). Aucun renouvellement, aucun moyen de paiement enregistré.
- Paiement par carte avec le **Card Widget SumUp** intégré à la page ; activation automatique et vérifiée côté serveur.
- Droits par offre :

| | Essentiel | Plus | Pro |
|---|---|---|---|
| CV et lettres illimités, PDF sans filigrane, modèles actuels, Entreprises (La Bonne Boîte) | ✓ | ✓ | ✓ |
| Aide IA « reformuler » (CV) | 3 au total | 50 par pass | 200 par pass |
| Lettre adaptée à une annonce (IA) | — | ✓ (compte dans le quota IA) | ✓ |
| Analyse du CV face à une offre (IA : score, mots manquants, 3 conseils) | — | — | ✓ (compte dans le quota IA) |
| Suivi des candidatures | — | — | ✓ |

- Page **Offres** publique, encart offres dans **Mon compte** (offre en cours, date de fin, IA utilisée/restante).
- Pages légales : **CGV**, mentions légales complétées, confidentialité complétée (paiements, SumUp).

## Non-objectifs (plus tard)
Relecture humaine à 19,90 €, abonnement, codes promo, factures PDF automatiques, nouveaux modèles visuels premium, espace administrateur (projet suivant), SEO (projet d'après).

## Anti-objectifs
- Un prélèvement que la personne n'a pas explicitement demandé, ou un prix affiché différent du prix payé.
- Un pass activé sans paiement confirmé par SumUp (le navigateur ne fait jamais foi).
- Un paiement confirmé sans pass (fenêtre fermée, réseau coupé) : le rappel serveur SumUp doit rattraper.
- Ventes ouvertes par erreur en production avant le feu vert.
- Perte d'accès à ce qui est gratuit aujourd'hui pour les CV et lettres.

## Contraintes
- Prix fixés côté serveur uniquement ; la page n'envoie que le nom de l'offre.
- Franchise de TVA : prix TTC = prix HT, mention « TVA non applicable, art. 293 B du CGI » sur la page de paiement, le reçu et les CGV.
- Contenu numérique fourni immédiatement : case obligatoire d'accord exprès pour l'exécution immédiate et de renoncement au droit de rétractation (art. L221-28 13° du Code de la consommation), et case d'acceptation des CGV.
- **Ventes fermées par défaut** : variable `SALES_OPEN=true` requise (activée seulement sur les aperçus avec un compte SumUp de test, puis en production au feu vert).
- Secrets uniquement dans Netlify : `SUMUP_API_KEY`, `SUMUP_MERCHANT_CODE`, `SUPABASE_SECRET_KEY`.
- RLS : la personne lit ses commandes, pass et usages ; seul le serveur (clé secrète) écrit commandes, pass et usages IA. Le suivi des candidatures est en écriture propre, réservé à un pass Pro actif (contrôlé en base).

## Approches considérées
- **Card Widget SumUp + création du paiement côté serveur + vérification serveur** — choisie : prix non modifiable, activation fiable, paiement sans quitter le site.
- Liens de paiement SumUp créés à la main — rejetée : pas d'activation automatique.
- Page de paiement hébergée par SumUp (redirection) — possible, mais fait quitter le site ; gardée en secours si le widget pose problème.
- Abonnement mensuel — rejeté : contraire au positionnement.

## Conception
**Base (migration 0004)**
- `orders` : id, user_id, offer (`plus`|`pro`), amount_cents, checkout_id (unique), status (`PENDING`|`PAID`|`FAILED`|`EXPIRED`), created_at, paid_at.
- `passes` : id, user_id, offer, order_id (unique), starts_at, ends_at.
- `ai_usage` : id, user_id, kind (`reformulate`|`letter`|`analysis`), created_at.
- `applications` (suivi) : id, user_id, company, job_title, status (`a_envoyer`|`envoyee`|`relance`|`entretien`|`refus`|`acceptee`), applied_on, follow_up_on, notes, created_at, updated_at.
- Fonction SQL `current_plan(uid)` → offre active la plus haute, date de fin, début du pass.
- Achat d'un pass alors qu'un pass est actif : le nouveau commence à la fin de l'actif s'il est de même offre ; un Pro acheté pendant un Plus commence tout de suite (le Plus continue en arrière-plan, sans effet).

**Fonctions Netlify**
- `POST /api/paiement` {offer} → vérifie la session et `SALES_OPEN`, crée la commande, crée le paiement SumUp (montant serveur, `checkout_reference` = id commande, `return_url` = `/api/paiement/rappel`, `redirect_url` = `#compte`), renvoie l'id du paiement SumUp.
- `POST /api/paiement/confirmer` {checkoutId} → relit le paiement chez SumUp ; si `PAID` et commande à la personne : passe la commande à `PAID` et crée le pass (idempotent).
- `POST /api/paiement/rappel` → appelé par SumUp ; même confirmation, par id de paiement.
- `GET /api/mon-offre` → offre, date de fin, IA utilisée / limite.
- `/api/assist` : contrôle du quota et de l'offre avant l'appel IA ; nouveaux modes `letter` (Plus+) et `analysis` (Pro) ; enregistre chaque appel réussi dans `ai_usage`.

**Pages**
- `#offres` (publique) : trois cartes, comparatif, « Paiement unique, aucun renouvellement », lien CGV. Lien depuis la page d'accueil et le menu.
- `#paiement-plus` / `#paiement-pro` (compte requis) : récapitulatif, prix, mention TVA, deux cases, puis le widget SumUp ; à la réussite, confirmation serveur puis message « Votre pass Plus est actif jusqu'au … ».
- `#compte` : encart « Mon offre ».
- Lettres : bouton « Adapter à l'annonce » (Plus, Pro) ; sinon invitation vers les offres.
- `#analyse` (Pro) : coller une annonce, choisir un CV, obtenir score, mots manquants, conseils.
- `#candidatures` (Pro) : tableau de suivi ; bouton « Ajouter au suivi » sur les cartes Entreprises.
- `#cgv` (publique).
- CSP : `https://gateway.sumup.com` dans script-src, connect-src, frame-src, img-src.

## Laissé au constructeur
Présentation exacte des cartes d'offres, textes des invitations à passer à une offre, formulation du prompt IA pour l'analyse (en restant fidèle aux faits), ordre des colonnes du suivi.

## Décisions prises par Claude (à vérifier)
- Noms Essentiel / Plus / Pro (évite la confusion avec les niveaux de CV).
- Quotas IA 3 / 50 / 200 et périmètre de chaque offre.
- Les CGV sont rédigées par Claude : à faire relire par un professionnel ; le médiateur de la consommation reste à choisir (champ « à compléter »).
