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
├── netlify/functions/assist.mts       # reformulation IA authentifiée côté serveur
├── package.json / package-lock.json   # dépendance OpenAI épinglée pour la fonction
├── netlify.toml                       # publication, runtime Node et en-têtes HTTP
└── README.md
```

Le site reste statique et ne demande aucune compilation front-end. Netlify construit aussi la fonction IA avec Node 22.

## Fonctionnalités actuelles

- Parcours guidé par niveau d’expérience, aperçu en direct et 12 modèles classiques de CV (4 par niveau pour Essentiel, les 12 avec Plus et Pro)
- Suggestions de compétences et de missions pour plus de 30 métiers
- Création de lettres de motivation et export PDF par impression navigateur
- Brouillons conservés localement jusqu’à leur enregistrement volontaire
- Connexion Supabase par e-mail/mot de passe, lien e-mail et Google; renvoi de confirmation et récupération du mot de passe
- CV et lettres isolés par utilisateur grâce à RLS
- Export local JSON, sauvegarde/restauration Google Drive avec autorisation et suppression du compte
- Reformulation IA facultative du profil et des missions, derrière une fonction Netlify qui vérifie la session Supabase

## Démarrage local

Depuis la racine du dépôt, servir les fichiers en HTTP, par exemple :

```powershell
python -m http.server 8000
```

Ouvrir ensuite `http://localhost:8000`. Les redirections locales doivent être autorisées dans **Supabase → Authentication → URL Configuration** pour tester l’authentification.

## Tests

- `npm test` : tests unitaires (Node 22).
- `npm run test:browser` : parcours réels dans Chrome sans écran, avec un faux Supabase. Nécessite Playwright (`PLAYWRIGHT_MODULE` peut pointer vers son `index.mjs`, `CHROME_PATH` vers Chrome).

## Supabase

Le projet utilise Supabase dans la région UE. Appliquer les migrations dans l’ordre :

1. `supabase/migrations/0001_init.sql` crée les tables, les politiques RLS et les fonctions d’authentification.
2. `supabase/migrations/0002_authenticated_data_api_grants.sql` accorde les privilèges Data API au rôle connecté; les politiques RLS continuent à limiter les lignes au propriétaire.
3. `supabase/migrations/0003_profiles_grants_and_hardening.sql` permet à chacun de lire et modifier son profil, et retire `TRUNCATE`, `REFERENCES` et `TRIGGER` aux rôles du navigateur.

Dans **Authentication → URL Configuration**, l’URL du site est `https://xms-creat.netlify.app`. Autoriser aussi `https://xms-creat.netlify.app/**` et les URL locales requises pour le développement.

Pour Google OAuth, l’URI autorisée côté Google est `https://nuovivnmfngkghbwhoqr.supabase.co/auth/v1/callback`; l’origine JavaScript autorisée est `https://xms-creat.netlify.app`.

### E-mails (à activer dans le tableau de bord)

Le site propose le renvoi du lien de confirmation et la réinitialisation du mot de passe. Pour livrer ces e-mails aux visiteurs, ajoutez un fournisseur SMTP transactionnel (par exemple Resend ou Brevo), vérifiez votre domaine d'envoi, puis configurez **Supabase → Authentication → SMTP Settings** avec l'hôte, le port, l'utilisateur, le mot de passe SMTP et l'adresse expéditeur. Ces identifiants restent uniquement dans Supabase; ne les ajoutez jamais au dépôt. Vérifiez également les modèles Confirmation et Reset Password dans **Authentication → Email Templates**. Le SMTP partagé de Supabase est limité aux destinataires autorisés de l'équipe et ne convient pas à un lancement public.

### Google Drive (autorisation à activer)

La sauvegarde crée un fichier JSON horodaté dans Drive; la restauration ajoute des copies aux documents du compte. Dans Google Cloud, activez **Google Drive API** pour le projet OAuth existant, ajoutez le scope `https://www.googleapis.com/auth/drive.file` à l'écran de consentement et autorisez l'origine JavaScript `https://xms-creat.netlify.app` sur le client Web. La connexion à Google pour s'authentifier et l'autorisation Drive sont deux consentements séparés. Le code ne conserve pas le jeton Drive dans le navigateur.

### Aide IA (activation Netlify)

Le texte sélectionné est envoyé seulement après une case d'autorisation puis un clic. La fonction refuse les appels sans session Supabase et limite les textes à 2 000 caractères. Elle utilise Netlify AI Gateway avec `gpt-5.4-mini`; chaque appel peut consommer les crédits du site. L'AI Gateway doit être disponible pour l'équipe Netlify et le projet doit avoir un déploiement de production. Aucun CV complet ni identité n'est envoyé automatiquement.

La clé `sb_publishable_...` dans `assets/js/config.js` est publique et peut être servie au navigateur. Ne jamais y placer une clé `service_role`, une clé secrète ou un mot de passe.

## Déploiement

Netlify publie la racine du dépôt depuis `main`. Chaque commit sur cette branche déclenche une publication automatique. `netlify.toml` définit les en-têtes HTTP, dont la politique de sécurité du contenu (CSP). Tout nouveau service externe (script, police, API) doit y être ajouté, sinon le navigateur le bloquera.

## Configuration et limites

La clé `sb_publishable_...` dans `assets/js/config.js` et le client ID OAuth Google sont des identifiants publics. Ne jamais placer dans le navigateur une clé `service_role`, un secret OAuth, un mot de passe SMTP ou une clé de fournisseur IA.

Les intégrations Google Drive et e-mail ne fonctionneront pleinement qu'après activation de leurs paramètres dans Google Cloud et Supabase. La reformulation IA dépend de l'AI Gateway et du plan Netlify. La fonction ne renvoie pas de contenu si l'identité Supabase ne peut pas être vérifiée.

