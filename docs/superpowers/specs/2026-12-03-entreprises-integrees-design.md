# Entreprises intégrées à la page — conception courte

Date : 2026-12-03 · Statut : approuvée par Anthony

## Intention
Une personne veut repérer les entreprises de son secteur près de chez elle pour leur envoyer une **candidature spontanée**, sans quitter XMS.CREAT. Aujourd'hui la page Entreprises ne fait que préparer des liens Google.

## Objectifs
- Afficher directement dans la page la liste des entreprises correspondant au secteur, au métier et à la localisation.
- Ne montrer que des **employeurs** : établissements actifs ayant au moins un salarié, les plus grands en premier.
- Pour chaque entreprise : nom, adresse, activité, tranche de salariés, bouton « Écrire ma lettre pour cette entreprise » (ouvre l'onglet Lettres avec entreprise et poste pré-remplis), lien Plan (OpenStreetMap ou Google Maps, ouvert seulement au clic).
- « Voir plus » pour charger la page suivante.

## Non-objectifs
Offres d'emploi, e-mails ou sites web des entreprises (absents de la source), carte intégrée.

## Anti-objectifs
- Une liste remplie d'auto-entrepreneurs sans salariés.
- Une page vide ou cassée si la source ne répond pas : message clair et lien de secours Google Maps.
- Envoyer les termes de recherche à un tiers commercial sans le dire.

## Approches considérées
- **A. API Recherche d'entreprises (État, recherche-entreprises.api.gouv.fr)** — gratuite, sans clé, appelable depuis le navigateur. Donne toutes les entreprises ; cherche par code d'activité (NAF), pas par métier. **Choisie.**
- **B. La Bonne Boîte (France Travail)** — classe les entreprises susceptibles d'embaucher par métier. Idéale pour la candidature spontanée mais demande un compte francetravail.io et une fonction serveur. **Plus tard**, en remplacement ou en complément de la source, sans changer l'interface.
- C. Garder Google — rejetée : c'est ce que la personne veut quitter.

## Décisions
- Secteur et métier → liste de codes NAF (table dans le code, par secteur, affinée par métier quand c'est pertinent). Si aucun code n'est trouvé pour le métier, on utilise ceux du secteur ; « Tous les secteurs » sans métier reconnu → recherche texte sur le métier.
- Localisation : code postal (5 chiffres) → `code_postal` ; département (2-3 caractères) → `departement` ; nom de ville → recherche de la commune via l'API Géo (geo.api.gouv.fr) pour obtenir ses codes postaux.
- Filtres : `etat_administratif=A`, tranches d'effectif à partir de « 1 ou 2 salariés », tri par taille décroissante côté navigateur sur la page reçue.
- On affiche l'établissement correspondant à la zone (pas forcément le siège).
- CSP : ajouter `https://recherche-entreprises.api.gouv.fr` et `https://geo.api.gouv.fr` à `connect-src`.
- Confidentialité : remplacer le paragraphe Google par la source publique de l'État ; rien n'est enregistré.

## Laissé au constructeur
Libellés exacts des tranches d'effectif, nombre de résultats par page (20-25), présentation mobile des cartes.
