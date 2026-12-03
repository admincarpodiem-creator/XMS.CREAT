// Espace administrateur : contrôle d'accès, journal, membres, pages SEO. Testable sans Netlify.
import { isOffer, OFFERS, passWindow } from './plans.mjs';

/** Laisse passer seulement une session dont le rôle (posé par Supabase, non modifiable par la personne) est « admin ». */
export async function adminGate(server, req) {
  const user = await server.getUser(req);
  if (!user) return { ok: false, status: 401, body: { error: 'Connectez-vous.' } };
  if (user.role !== 'admin') return { ok: false, status: 403, body: { error: 'Accès réservé.' } };
  return { ok: true, admin: user };
}

/** Note une action d'administration (qui, quoi, sur qui). */
export async function logAction(server, adminId, action, targetUserId = null, details = {}) {
  await server.db('admin_actions', { method: 'POST', body: { admin_id: adminId, action, target_user_id: targetUserId, details }, prefer: 'return=minimal' });
}

/* ---------- Membres ---------- */

export const PAGE_SIZE = 50;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ok = (body, status = 200) => ({ status, body });
const bad = (error, status = 400) => ({ status, body: { error } });

async function findMember(server, id) {
  const rows = await server.db('rpc/admin_member', { method: 'POST', body: { uid: id } });
  return (rows && rows[0]) || null;
}

export async function listMembers(server, q = '', page = 1) {
  const p = Math.max(1, Math.min(10_000, parseInt(page, 10) || 1));
  const rows = await server.db('rpc/admin_members', { method: 'POST', body: { q: String(q || '').slice(0, 200), lim: PAGE_SIZE, off: (p - 1) * PAGE_SIZE } }) || [];
  const total = rows.length ? Number(rows[0].total) : 0;
  return ok({ members: rows.map(({ total: _t, ...m }) => m), total, page: p, pageSize: PAGE_SIZE });
}

export async function getMember(server, id) {
  if (!UUID.test(id)) return bad('Membre inconnu.');
  const member = await findMember(server, id);
  if (!member) return bad('Ce membre n’existe plus.', 404);
  const orders = await server.db(`orders?select=id,offer,amount_cents,status,created_at,paid_at&user_id=eq.${id}&order=created_at.desc`);
  const passes = await server.db(`passes?select=id,offer,starts_at,ends_at,order_id&user_id=eq.${id}&order=starts_at.desc`);
  return ok({ member, orders: orders || [], passes: passes || [] });
}

export async function givePass(server, admin, id, offer, days = 30) {
  if (!UUID.test(id)) return bad('Membre inconnu.');
  if (!isOffer(offer)) return bad('Offre inconnue.');
  const d = Number(days);
  if (!Number.isInteger(d) || d < 1 || d > 365) return bad('Durée entre 1 et 365 jours.');
  if (!(await findMember(server, id))) return bad('Ce membre n’existe plus.', 404);
  const existing = await server.db(`passes?select=offer,starts_at,ends_at&user_id=eq.${id}`);
  const w = passWindow(existing || [], offer, new Date());
  const ends = new Date(new Date(w.starts_at).getTime() + d * 86_400_000).toISOString();
  const pass = { user_id: id, offer, order_id: null, starts_at: w.starts_at, ends_at: ends };
  await server.db('passes', { method: 'POST', body: pass, prefer: 'return=minimal' });
  await logAction(server, admin.id, 'pass_offert', id, { offer, days: d, starts_at: pass.starts_at, ends_at: ends });
  return ok({ pass, name: OFFERS[offer].name }, 201);
}

export async function refundOrder(server, admin, orderId) {
  if (!UUID.test(orderId) && !/^[\w-]{1,80}$/.test(orderId)) return bad('Commande inconnue.');
  const rows = await server.db(`orders?id=eq.${encodeURIComponent(orderId)}&status=eq.PAID`, { method: 'PATCH', body: { status: 'REFUNDED' }, prefer: 'return=representation' });
  if (!rows || !rows.length) return bad('Cette commande n’est pas (ou plus) payée.', 409);
  await server.db(`passes?order_id=eq.${encodeURIComponent(orderId)}`, { method: 'DELETE' });
  await logAction(server, admin.id, 'commande_remboursee', rows[0].user_id || null, { order_id: orderId, offer: rows[0].offer, amount_cents: rows[0].amount_cents });
  return ok({ refunded: true });
}

export async function setBlocked(server, admin, id, blocked) {
  if (!UUID.test(id)) return bad('Membre inconnu.');
  if (id === admin.id) return bad('Vous ne pouvez pas bloquer votre propre compte.');
  await server.authAdmin(`users/${id}`, { method: 'PUT', body: { ban_duration: blocked ? '876000h' : 'none' } });
  await logAction(server, admin.id, blocked ? 'membre_bloque' : 'membre_debloque', id);
  return ok({ blocked: !!blocked });
}

export async function deleteMember(server, admin, id) {
  if (!UUID.test(id)) return bad('Membre inconnu.');
  if (id === admin.id) return bad('Vous ne pouvez pas supprimer votre propre compte.');
  const m = await findMember(server, id);
  if (!m) return bad('Ce membre n’existe plus.', 404);
  await server.authAdmin(`users/${id}`, { method: 'DELETE' });
  await logAction(server, admin.id, 'membre_supprime', id, { email: m.email });
  return ok({ deleted: true });
}
