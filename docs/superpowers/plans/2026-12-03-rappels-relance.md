# Rappels de relance par e-mail — plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Envoyer chaque matin aux clients Pro un e-mail listant leurs candidatures à relancer ce jour-là.

**Architecture:** Fonction SQL `due_followups(day)` (service_role) → fonction Netlify programmée qui envoie via SMTP (nodemailer) ; désinscription signée HMAC (page GET + POST) ; case dans « Mon compte ».

**Tech Stack:** Supabase (Postgres, REST), fonctions Netlify (Node 22, esbuild), nodemailer, `node --test`.

**Spec:** `docs/superpowers/specs/2026-12-03-rappels-relance-design.md`

## Global Constraints
- Activé par défaut ; seulement Pro actif ; statuts `refus` et `acceptee` exclus.
- Un e-mail par client et par jour ; aucun contenu de CV.
- Sans `SMTP_HOST`/`SMTP_USER`/`SMTP_PASS` : aucun envoi, journal « smtp non configuré ».
- Désinscription jamais en GET ; en-têtes `List-Unsubscribe` + `List-Unsubscribe-Post: List-Unsubscribe=One-Click`.
- Typographie française (espace insécable avant « : ; ! ? »), vérifiée par `tests/typo.test.mjs` pour le JS client.

## Review Focus
1. Signature de désinscription falsifiée ou absente → 400, rien n'est modifié.
2. Nom d'entreprise contenant du HTML → échappé dans l'e-mail.
3. Un envoi qui échoue pour un client n'arrête pas les autres.
4. Client sans e-mail → ignoré.
5. SMTP non configuré → aucune tentative d'envoi.

---

### Task 1: Base de données (migration 0008)
**Files:** Create `supabase/migrations/0008_rappels_relance.sql`
- [ ] `alter table public.profiles add column followup_emails boolean not null default true;`
- [ ] Fonction `public.due_followups(day date) returns table (user_id uuid, email text, first_name text, items jsonb)` security definer, `search_path=''` ; jointure `applications` × `auth.users` × `profiles` × pass Pro actif ; `follow_up_on = day`, statut hors `refus`/`acceptee`, `coalesce(p.followup_emails,true)` ; `items` = `jsonb_agg(jsonb_build_object('company',company,'job_title',job_title) order by company)`.
- [ ] `revoke execute … from public, anon, authenticated; grant execute … to service_role;`
- [ ] Appliquer en production (accord d'Anthony requis), vérifier avec `select * from public.due_followups(current_date)`.

### Task 2: Logique serveur `netlify/lib/followups.mjs`
**Interfaces — Produces:** `unsubSig(secret: string, uid: string): string` (hex HMAC-SHA256 de `'unsub:'+uid`) ; `unsubUrl(secret, uid): string` ; `emailFor(row, {site, secret}) → {to, subject, text, html, headers}` ; `async runFollowups({db, send, secret, day, log}) → {sent, failed, skipped}` ; `async stopFollowups({db, secret, uid, sig}) → boolean`.
**Test:** `tests/followups.test.mjs`
- [ ] Tests : signature stable et différente par uid ; `emailFor` échappe `<b>`, contient le lien Candidatures, l'URL de désinscription et les en-têtes List-Unsubscribe ; sujet singulier/pluriel ; `runFollowups` appelle `rpc/due_followups` avec la date, saute les lignes sans e-mail, continue après un échec d'envoi, compte sent/failed/skipped ; `stopFollowups` refuse une mauvaise signature (aucun appel db) et sinon PATCH `profiles?id=eq.<uid>` `{followup_emails:false}`.
- [ ] Implémenter, `npm test` vert, commit.

### Task 3: Fonctions Netlify
**Files:** Create `netlify/functions/followups.mts` (`config = { schedule: '0 7 * * *' }`, nodemailer `createTransport({host, port: SMTP_PORT||465, secure: port==465, auth})`, expéditeur `XMS.CREAT <SMTP_USER>`), `netlify/functions/rappels.mts` (`path: '/api/rappels/stop'` ; GET → page HTML avec formulaire POST ; POST → `stopFollowups`, page de confirmation ; 400 si signature invalide). `package.json` : dépendance `nodemailer`. `makeServer().db` réutilisé pour l'accès base.
- [ ] Ajouter la page HTML dans `followups.mjs` : `stopPage({uid, sig, done, error}) → string` (testée : formulaire `method="post"`, uid/sig échappés).
- [ ] `npm test` vert, commit.

### Task 4: Mon compte + confidentialité
**Files:** Modify `assets/js/app.js` (`viewAccount`, texte de confidentialité).
- [ ] Case `#followupMails` « Recevoir un e-mail le jour de mes relances (offre Pro) » ; lecture `profiles.followup_emails`, mise à jour au changement, message « Enregistré. ».
- [ ] Phrase de confidentialité : e-mail de rappel envoyé via la messagerie de XMS.CREAT (Infomaniak), désactivable.
- [ ] Test navigateur : la case est cochée par défaut et l'appel `update` part au clic. `npm test` + `test:browser` verts, commit.

### Task 5: Mise en ligne
- [ ] Anthony ajoute `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` dans Netlify.
- [ ] Push `main`, vérifier le déploiement (fonction programmée listée), mettre à jour la note d'état du projet.
