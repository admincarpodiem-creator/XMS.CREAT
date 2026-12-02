# XMS.CREAT

Application web en français pour créer un CV et une lettre de motivation, les exporter en PDF et les retrouver dans un espace personnel.

## Structure du projet

```text
.
├── index.html                         # structure de la page et navigation
├── assets/
│   ├── css/app.css                    # styles du site et feuilles A4
│   └── js/
│       ├── config.js                  # URL Supabase et clé publishable
│       ├── content.js                 # métiers, compétences, modèles et textes
│       └── app.js                     # parcours, rendu, authentification et stockage
├── supabase/migrations/               # schéma, politiques RLS et privilèges Data API
├── netlify.toml                       # publication statique et en-têtes HTTP
└── README.md
```

Les fichiers sont servis tels quels par Netlify; aucune compilation ni dépendance npm n’est nécessaire.

## Fonctionnalités actuelles

- Parcours guidé par niveau d’expérience, aperçu en direct et modèles de CV
- Suggestions de compétences et de missions pour plus de 30 métiers
- Création de lettres de motivation et export PDF par impression navigateur
- Brouillons conservés localement jusqu’à leur enregistrement volontaire
- Connexion Supabase par e-mail/mot de passe et Google
- CV et lettres isolés par utilisateur grâce à RLS
- Export des données et suppression du compte

## Démarrage local

Depuis la racine du dépôt, servir les fichiers en HTTP, par exemple :

```powershell
python -m http.server 8000
```

Ouvrir ensuite `http://localhost:8000`. Les redirections locales doivent être autorisées dans **Supabase → Authentication → URL Configuration** pour tester l’authentification.

## Supabase

Le projet utilise Supabase dans la région UE. Appliquer les migrations dans l’ordre :

1. `supabase/migrations/0001_init.sql` crée les tables, les politiques RLS et les fonctions d’authentification.
2. `supabase/migrations/0002_authenticated_data_api_grants.sql` accorde les privilèges Data API au rôle connecté; les politiques RLS continuent à limiter les lignes au propriétaire.

Dans **Authentication → URL Configuration**, l’URL du site est `https://xms-creat.netlify.app`. Autoriser aussi `https://xms-creat.netlify.app/**` et les URL locales requises pour le développement.

Pour Google OAuth, l’URI autorisée côté Google est `https://nuovivnmfngkghbwhoqr.supabase.co/auth/v1/callback`; l’origine JavaScript autorisée est `https://xms-creat.netlify.app`.

Pour que les inscriptions et liens de confirmation par e-mail fonctionnent pour tout le monde, configurer un fournisseur SMTP personnalisé dans Supabase Auth.

La clé `sb_publishable_...` dans `assets/js/config.js` est publique et peut être servie au navigateur. Ne jamais y placer une clé `service_role`, une clé secrète ou un mot de passe.

## Déploiement

Netlify publie la racine du dépôt depuis `main`. Chaque commit sur cette branche déclenche une publication automatique. `netlify.toml` définit les en-têtes HTTP.

## Pistes proposées pour la suite

Priorité recommandée : terminer SMTP pour l’inscription par e-mail; ajouter ensuite la sauvegarde/export vers Google Drive, des modèles adaptés à plusieurs secteurs, puis une aide IA facultative pour reformuler les expériences. La synchronisation d’offres France Travail et une offre premium avec paiement ne sont pertinentes qu’après validation de l’usage.
