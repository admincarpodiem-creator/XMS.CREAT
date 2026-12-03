// Rappels de relance par e-mail (offre Pro) : contenu, envoi du jour, désinscription.
import { createHmac, timingSafeEqual } from 'node:crypto';
import { OFFERS, priceLabel } from './plans.mjs';

const SITE = 'https://xms-creat.fr';
const NBSP = ' ';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// kind : 'unsub' (rappels de relance) ou 'pass' (fin de pass).
export const KINDS = { unsub: 'followup_emails', pass: 'pass_emails' };
export const unsubSig = (secret, uid, kind = 'unsub') => createHmac('sha256', String(secret)).update(kind + ':' + uid).digest('hex');
export const unsubUrl = (secret, uid, site = SITE, kind = 'unsub') => `${site}/api/rappels/stop?u=${encodeURIComponent(uid)}&s=${unsubSig(secret, uid, kind)}${kind === 'pass' ? '&t=pass' : ''}`;

export function emailFor(row, { site = SITE, secret }) {
  const items = row.items || [], n = items.length;
  const stop = unsubUrl(secret, row.user_id, site), page = `${site}/#candidatures`;
  const hello = row.first_name ? `Bonjour ${row.first_name},` : 'Bonjour,';
  const line = i => i.job_title ? `${i.company} — ${i.job_title}` : i.company;
  const subject = `${n} candidature${n > 1 ? 's' : ''} à relancer aujourd’hui`;
  const intro = n > 1 ? `Vous aviez prévu de relancer ces ${n} candidatures aujourd’hui${NBSP}:` : `Vous aviez prévu de relancer cette candidature aujourd’hui${NBSP}:`;
  const tip = 'Un court message suffit : rappelez le poste, la date de votre envoi et redites votre intérêt.'.replace(' :', NBSP + ':');
  const text = `${hello}\n\n${intro}\n\n${items.map(i => '- ' + line(i)).join('\n')}\n\n${tip}\n\nVotre suivi${NBSP}: ${page}\n\n—\nXMS.CREAT\nVous recevez ce rappel parce que vous avez fixé une date de relance dans votre suivi (offre Pro). Ne plus recevoir ces rappels${NBSP}: ${stop}\n`;
  const html = `<!doctype html><html lang="fr"><body style="margin:0;background:#f7f6f4;font-family:Arial,Helvetica,sans-serif;color:#0f1b3d">
<div style="max-width:560px;margin:0 auto;padding:28px 20px"><p style="font-weight:800;font-size:18px;margin:0 0 20px">XMS<span style="color:#e5533d">.</span><span style="font-weight:400">CREAT</span></p>
<div style="background:#fff;border:1px solid #e7e4e0;border-radius:12px;padding:24px"><p style="margin:0 0 12px">${esc(hello)}</p><p style="margin:0 0 12px">${esc(intro)}</p>
<ul style="margin:0 0 16px;padding-left:20px">${items.map(i => `<li style="margin:4px 0"><strong>${esc(i.company)}</strong>${i.job_title ? ` — ${esc(i.job_title)}` : ''}</li>`).join('')}</ul>
<p style="margin:0 0 20px;color:#4e5b70">${esc(tip)}</p><a href="${esc(page)}" style="display:inline-block;background:#0f1b3d;color:#fff;text-decoration:none;padding:12px 18px;border-radius:8px;font-weight:700">Ouvrir mon suivi</a></div>
<p style="font-size:12px;color:#727d90;line-height:1.6;margin:18px 4px 0">Vous recevez ce rappel parce que vous avez fixé une date de relance dans votre suivi (offre Pro). <a href="${esc(stop)}" style="color:#727d90">Ne plus recevoir ces rappels</a>.</p></div></body></html>`;
  return { to: row.email, subject, text, html, headers: { 'List-Unsubscribe': `<${stop}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' } };
}

/** Date du jour à Paris, au format AAAA-MM-JJ. */
export const parisDay = (d = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(d);

export async function runFollowups({ db, send, secret, site = SITE, day = parisDay(), log = console.log }) {
  const rows = (await db('rpc/due_followups', { method: 'POST', body: { day } })) || [];
  const out = { sent: 0, failed: 0, skipped: 0 };
  for (const row of rows) {
    if (!row.email || !(row.items || []).length) { out.skipped++; continue; }
    try { await send(emailFor(row, { site, secret })); out.sent++; } catch (e) { out.failed++; log('rappel non envoyé', row.user_id, e && e.message); }
  }
  log('rappels', day, JSON.stringify(out));
  return out;
}

/** Date longue à Paris : « samedi 6 décembre ». */
export const longDay = iso => new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(iso));
/** Jour (Paris) situé n jours après maintenant. */
export const parisDayIn = (n, now = new Date()) => parisDay(new Date(now.getTime() + n * 86_400_000));

export function passEmailFor(row, { site = SITE, secret }) {
  const name = (OFFERS[row.offer] || OFFERS.plus).name, when = longDay(row.ends_at);
  const stop = unsubUrl(secret, row.user_id, site, 'pass'), offers = `${site}/#offres`;
  const hello = row.first_name ? `Bonjour ${row.first_name},` : 'Bonjour,';
  const keep = ['vos CV et vos lettres, enregistrés dans votre espace', 'le bilan métier et l’export PDF'];
  const stops = [...(row.offer === 'pro' ? ['le suivi des candidatures (toujours consultable, mais plus modifiable)', 'les rappels de relance par e-mail', 'l’analyse de votre CV face à une offre'] : []), 'la recherche d’entreprises qui recrutent', 'l’aide IA étendue (retour aux 3 aides de l’offre gratuite)'];
  const again = `Pour continuer, un nouveau pass coûte ${priceLabel('plus').replace(' ', NBSP)} (Plus) ou ${priceLabel('pro').replace(' ', NBSP)} (Pro) pour 30${NBSP}jours, sans abonnement.`;
  const subject = `Votre pass ${name} se termine ${when}`;
  const intro = `Votre pass ${name} se termine ${when}.`;
  const text = `${hello}\n\n${intro}\n\nVous gardez${NBSP}:\n${keep.map(k => '- ' + k).join('\n')}\n\nÀ la fin du pass, ces fonctions s’arrêtent${NBSP}:\n${stops.map(k => '- ' + k).join('\n')}\n\n${again}\nVoir les offres${NBSP}: ${offers}\n\n—\nXMS.CREAT\nVous recevez ce message parce que vous avez acheté un pass. Ne plus être prévenu avant la fin d’un pass${NBSP}: ${stop}\n`;
  const ul = items => `<ul style="margin:0 0 14px;padding-left:20px">${items.map(i => `<li style="margin:4px 0">${esc(i)}</li>`).join('')}</ul>`;
  const html = `<!doctype html><html lang="fr"><body style="margin:0;background:#f7f6f4;font-family:Arial,Helvetica,sans-serif;color:#0f1b3d">
<div style="max-width:560px;margin:0 auto;padding:28px 20px"><p style="font-weight:800;font-size:18px;margin:0 0 20px">XMS<span style="color:#e5533d">.</span><span style="font-weight:400">CREAT</span></p>
<div style="background:#fff;border:1px solid #e7e4e0;border-radius:12px;padding:24px"><p style="margin:0 0 12px">${esc(hello)}</p><p style="margin:0 0 16px;font-size:17px"><strong>${esc(intro)}</strong></p>
<p style="margin:0 0 6px">Vous gardez${NBSP}:</p>${ul(keep)}<p style="margin:0 0 6px">À la fin du pass, ces fonctions s’arrêtent${NBSP}:</p>${ul(stops)}
<p style="margin:0 0 20px;color:#4e5b70">${esc(again)}</p><a href="${esc(offers)}" style="display:inline-block;background:#0f1b3d;color:#fff;text-decoration:none;padding:12px 18px;border-radius:8px;font-weight:700">Voir les offres</a></div>
<p style="font-size:12px;color:#727d90;line-height:1.6;margin:18px 4px 0">Vous recevez ce message parce que vous avez acheté un pass. <a href="${esc(stop)}" style="color:#727d90">Ne plus être prévenu avant la fin d’un pass</a>.</p></div></body></html>`;
  return { to: row.email, subject, text, html, headers: { 'List-Unsubscribe': `<${stop}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' } };
}

/** Pass qui se terminent dans 3 jours (jour de Paris). */
export async function runPassReminders({ db, send, secret, site = SITE, day = parisDayIn(3), log = console.log }) {
  const rows = (await db('rpc/ending_passes', { method: 'POST', body: { day } })) || [];
  const out = { sent: 0, failed: 0, skipped: 0 };
  for (const row of rows) {
    if (!row.email || !row.ends_at) { out.skipped++; continue; }
    try { await send(passEmailFor(row, { site, secret })); out.sent++; } catch (e) { out.failed++; log('fin de pass non envoyée', row.user_id, e && e.message); }
  }
  log('fins de pass', day, JSON.stringify(out));
  return out;
}

export function validSig(secret, uid, sig, kind = 'unsub') {
  if (!uid || !KINDS[kind] || typeof sig !== 'string' || !/^[0-9a-f]{64}$/.test(sig)) return false;
  return timingSafeEqual(Buffer.from(unsubSig(secret, uid, kind), 'hex'), Buffer.from(sig, 'hex'));
}

export async function stopFollowups({ db, secret, uid, sig, kind = 'unsub' }) {
  if (!validSig(secret, uid, sig, kind)) return false;
  await db(`profiles?id=eq.${encodeURIComponent(uid)}`, { method: 'PATCH', body: { [KINDS[kind]]: false } });
  return true;
}

export function stopPage({ uid = '', sig = '', done = false, error = false, kind = 'unsub' } = {}) {
  if (kind === 'pass' && !error) {
    const b = done
      ? `<h1>C’est noté</h1><p>Vous ne recevrez plus d’e-mail avant la fin de vos pass. Vous pouvez le réactiver dans «${NBSP}Mon compte${NBSP}».</p>`
      : `<h1>Ne plus être prévenu avant la fin d’un pass${NBSP}?</h1><p>Vous ne recevrez plus d’e-mail quelques jours avant la fin de vos pass. Vos documents ne changent pas.</p><form method="post" action="/api/rappels/stop?u=${esc(encodeURIComponent(uid))}&amp;s=${esc(sig)}&amp;t=pass"><button type="submit">Ne plus être prévenu</button></form>`;
    return shell(b);
  }
  const body = error
    ? `<h1>Ce lien n’est pas valide</h1><p>Vous pouvez arrêter les rappels depuis votre compte, rubrique «${NBSP}Mon compte${NBSP}».</p>`
    : done
      ? `<h1>C’est noté</h1><p>Vous ne recevrez plus de rappels de relance par e-mail. Vous pouvez les réactiver dans «${NBSP}Mon compte${NBSP}».</p>`
      : `<h1>Arrêter les rappels de relance${NBSP}?</h1><p>Vous ne recevrez plus d’e-mail le jour de vos relances. Votre suivi des candidatures ne change pas.</p><form method="post" action="/api/rappels/stop?u=${esc(encodeURIComponent(uid))}&amp;s=${esc(sig)}"><button type="submit">Arrêter les rappels</button></form>`;
  return shell(body);
}

function shell(body) {
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Rappels de relance — XMS.CREAT</title>
<style>body{margin:0;background:#f7f6f4;font-family:Inter,Arial,sans-serif;color:#0f1b3d}main{max-width:520px;margin:60px auto;padding:28px;background:#fff;border:1px solid #e7e4e0;border-radius:14px}h1{font-size:24px;margin:0 0 12px}p{color:#4e5b70;line-height:1.6}button{font:inherit;font-weight:700;background:#0f1b3d;color:#fff;border:0;border-radius:8px;padding:12px 18px;cursor:pointer}a{color:#a84635}</style></head>
<body><main>${body}<p><a href="/#compte">Mon compte</a> · <a href="/">XMS.CREAT</a></p></main></body></html>`;
}
