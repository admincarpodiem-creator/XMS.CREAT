# Rappels de relance par e-mail — conception (court)

Validé par Anthony le 3 décembre 2026.

## Pourquoi
Le suivi des candidatures (Pro) permet de fixer une date de relance, mais le client ne la voit que s'il revient sur la page. Un e-mail le jour J rend la fonction utile et justifie l'offre Pro.

## Objectifs / non-objectifs
- Un e-mail par client et par jour, listant les candidatures à relancer ce jour-là.
- Seulement pour les comptes Pro actifs, statut autre que « Refus » / « Acceptée ».
- **Activé par défaut** (décision d'Anthony), désactivable dans « Mon compte » et par lien dans l'e-mail.
- Non-objectifs : pas de rappel de fin de pass (plus tard), pas de contenu de CV ni pièce jointe, pas de publicité.
- Anti-objectif : désinscrire quelqu'un à son insu (les antivirus de messagerie ouvrent les liens) → le lien mène à une page avec un bouton, la désinscription se fait en POST.

## Approches envisagées
1. **Fonction Netlify programmée + SMTP Infomaniak (retenue).** Même hébergement que le reste, boîte déjà utilisée par Supabase. Il faut ajouter `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS` (et `SMTP_PORT`, 465 par défaut) dans Netlify.
2. Supabase pg_cron + Edge Function : deuxième endroit où du code tourne, plus difficile à tester avec la suite actuelle.
3. Service d'envoi tiers (Resend, Brevo) : nouveau compte, nouveau sous-traitant à déclarer.

## Conception
- **Base (migration 0008)** : `profiles.followup_emails boolean not null default true` ; fonction `due_followups(day date)` (security definer, réservée à `service_role`) qui renvoie, pour chaque client Pro actif ayant gardé les rappels, son e-mail, son prénom et la liste (entreprise, poste) des candidatures dont `follow_up_on = day`.
- **Fonction programmée** `netlify/functions/followups.mts`, chaque jour à 7 h UTC (8 h à Paris en hiver, 9 h en été). Logique dans `netlify/lib/followups.mjs` (testable sans réseau) : lecture via `due_followups`, construction du texte et du HTML, envoi par nodemailer. Sans configuration SMTP : rien n'est envoyé, un message est journalisé.
- **Désinscription** : lien `/api/rappels/stop?u=<id>&s=<signature>` (HMAC-SHA256 avec la clé secrète Supabase). GET = page avec un bouton ; POST = `followup_emails = false`. En-têtes `List-Unsubscribe` et `List-Unsubscribe-Post` (désinscription en un clic des messageries).
- **Mon compte** : case « Recevoir un e-mail le jour de mes relances (offre Pro) ».
- **Confidentialité** : une phrase sur ces e-mails.

## Laissé au constructeur
Mise en page exacte de l'e-mail, textes, messages d'erreur.
