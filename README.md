# XMS.CREAT

Site de création de CV et de lettres de motivation, protégé par une connexion e-mail ou Google. Les brouillons restent dans le navigateur jusqu'à leur enregistrement dans l'espace personnel.

## Fonctionnalités

- Parcours guidé selon le niveau d'expérience, aperçu en direct et modèles de CV
- Suggestions de compétences et de missions pour 31 métiers
- Création de lettres de motivation et export PDF via le navigateur
- Comptes Supabase Auth par e-mail/mot de passe et Google
- CV et lettres enregistrés dans Supabase, avec RLS pour isoler les données de chaque compte

## Configuration Supabase Auth

Le projet Supabase est `nuovivnmfngkghbwhoqr` (région `eu-west-1`). Le schéma de `supabase/migrations/0001_init.sql` doit être appliqué avant le déploiement.

Dans **Authentication → URL Configuration** :

- Site URL : `https://xms-creat.netlify.app`
- Redirect URL autorisée : `https://xms-creat.netlify.app/**`

Dans **Authentication → Sign-in Providers → Google**, activez Google avec un Client ID et un Client Secret OAuth Web. L'URI de retour à ajouter dans Google Cloud est :

`https://nuovivnmfngkghbwhoqr.supabase.co/auth/v1/callback`

Ajoutez aussi `https://xms-creat.netlify.app` comme origine JavaScript autorisée dans Google Cloud.

Pour envoyer des liens de confirmation et de connexion aux personnes en dehors de l'organisation Supabase, configurez un fournisseur SMTP personnalisé dans les paramètres Auth. Le service e-mail par défaut de Supabase est réservé aux membres de l'organisation.

La clé publishable utilisée par la page est prévue pour un client public. Ne mettez jamais une clé `service_role` ou une clé secrète dans `index.html`.

## Mise en ligne

Publiez le dossier racine avec Netlify (`netlify.toml` configure les en-têtes HTTP).
