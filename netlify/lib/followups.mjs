// Rappels de relance par e-mail (offre Pro) : contenu, envoi du jour, désinscription.
import { createHmac, timingSafeEqual } from 'node:crypto';

const SITE = 'https://xms-creat.fr';
const NBSP = ' ';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const unsubSig = (secret, uid) => createHmac('sha256', String(secret)).update('unsub:' + uid).digest('hex');
export const unsubUrl = (secret, uid, site = SITE) => `${site}/api/rappels/stop?u=${encodeURIComponent(uid)}&s=${unsubSig(secret, uid)}`;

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

export function validSig(secret, uid, sig) {
  if (!uid || typeof sig !== 'string' || !/^[0-9a-f]{64}$/.test(sig)) return false;
  return timingSafeEqual(Buffer.from(unsubSig(secret, uid), 'hex'), Buffer.from(sig, 'hex'));
}

export async function stopFollowups({ db, secret, uid, sig }) {
  if (!validSig(secret, uid, sig)) return false;
  await db(`profiles?id=eq.${encodeURIComponent(uid)}`, { method: 'PATCH', body: { followup_emails: false } });
  return true;
}

export function stopPage({ uid = '', sig = '', done = false, error = false } = {}) {
  const body = error
    ? `<h1>Ce lien n’est pas valide</h1><p>Vous pouvez arrêter les rappels depuis votre compte, rubrique «${NBSP}Mon compte${NBSP}».</p>`
    : done
      ? `<h1>C’est noté</h1><p>Vous ne recevrez plus de rappels de relance par e-mail. Vous pouvez les réactiver dans «${NBSP}Mon compte${NBSP}».</p>`
      : `<h1>Arrêter les rappels de relance${NBSP}?</h1><p>Vous ne recevrez plus d’e-mail le jour de vos relances. Votre suivi des candidatures ne change pas.</p><form method="post" action="/api/rappels/stop?u=${esc(encodeURIComponent(uid))}&amp;s=${esc(sig)}"><button type="submit">Arrêter les rappels</button></form>`;
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Rappels de relance — XMS.CREAT</title>
<style>body{margin:0;background:#f7f6f4;font-family:Inter,Arial,sans-serif;color:#0f1b3d}main{max-width:520px;margin:60px auto;padding:28px;background:#fff;border:1px solid #e7e4e0;border-radius:14px}h1{font-size:24px;margin:0 0 12px}p{color:#4e5b70;line-height:1.6}button{font:inherit;font-weight:700;background:#0f1b3d;color:#fff;border:0;border-radius:8px;padding:12px 18px;cursor:pointer}a{color:#a84635}</style></head>
<body><main>${body}<p><a href="/#compte">Mon compte</a> · <a href="/">XMS.CREAT</a></p></main></body></html>`;
}
