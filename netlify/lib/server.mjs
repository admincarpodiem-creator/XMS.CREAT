// Outils serveur : session Supabase, base (clé secrète), SumUp, confirmation des commandes.
import { OFFERS, passWindow, aiLimit } from './plans.mjs';

export const SUPABASE_URL = 'https://nuovivnmfngkghbwhoqr.supabase.co';
export const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_fLaD6dHj3xl1iIT52cd9Tw_WrfHM256';
const SUMUP = 'https://api.sumup.com/v0.1/checkouts';
const HEADERS = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' };
export const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: HEADERS });

export function makeServer({ fetch: f = fetch, env = process.env } = {}) {
  const secret = () => { const k = (env.SUPABASE_SECRET_KEY || '').trim(); if (!k) throw Object.assign(new Error('config'), { code: 'not-configured' }); return k; };

  async function getUser(req) {
    const token = req.headers.get('authorization')?.match(/^Bearer\s+(.+)$/i)?.[1];
    if (!token) return null;
    const r = await f(`${SUPABASE_URL}/auth/v1/user`, { headers: { apikey: SUPABASE_PUBLISHABLE_KEY, Authorization: `Bearer ${token}` } }).catch(() => null);
    if (!r || !r.ok) return null;
    const u = await r.json().catch(() => ({}));
    return u && u.id ? { id: u.id, email: u.email || '', role: u.app_metadata?.role ?? null } : null;
  }

  async function db(path, { method = 'GET', body, prefer } = {}) {
    const headers = { apikey: secret(), 'Content-Type': 'application/json', Accept: 'application/json' };
    if (prefer) headers.Prefer = prefer;
    const r = await f(`${SUPABASE_URL}/rest/v1/${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
    if (!r.ok) throw Object.assign(new Error('db ' + r.status), { code: 'db', status: r.status });
    if (r.status === 204) return null;
    const text = await r.text();
    return text ? JSON.parse(text) : null;
  }

  /** API d'administration de Supabase Auth (blocage, suppression), avec la clé secrète. */
  async function authAdmin(path, { method = 'GET', body } = {}) {
    const k = secret();
    const r = await f(`${SUPABASE_URL}/auth/v1/admin/${path}`, { method, headers: { apikey: k, Authorization: `Bearer ${k}`, 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) });
    if (!r.ok) throw Object.assign(new Error('auth ' + r.status), { code: 'auth', status: r.status });
    return r.json().catch(() => null);
  }

  async function plan(userId) {
    const rows = await db('rpc/current_plan', { method: 'POST', body: { uid: userId } });
    const p = Array.isArray(rows) && rows[0];
    return p ? { offer: p.offer, starts_at: p.starts_at, ends_at: p.ends_at } : { offer: null, starts_at: null, ends_at: null };
  }

  const usageSince = current => (current.offer ? `&created_at=gte.${encodeURIComponent(current.starts_at)}` : '');

  /** Réserve une utilisation de l'IA avant l'appel : la ligne est écrite, puis on compte les lignes jusqu'à elle.
      Deux demandes simultanées pour la dernière place : seule la plus ancienne passe. */
  async function reserveAi(userId, current, kind) {
    const limit = aiLimit(current.offer);
    const rows = await db('ai_usage', { method: 'POST', body: { user_id: userId, kind }, prefer: 'return=representation' });
    const id = rows && rows[0] && rows[0].id;
    if (!id) throw Object.assign(new Error('ai_usage'), { code: 'db' });
    const upTo = await db(`ai_usage?select=id&user_id=eq.${userId}${usageSince(current)}&id=lte.${id}`);
    const used = (upTo || []).length;
    if (used > limit) { await releaseAi(id); return { ok: false, used: used - 1, limit }; }
    return { ok: true, id, used, limit };
  }

  /** Rend une réservation quand l'IA n'a rien produit. */
  async function releaseAi(id) {
    await db(`ai_usage?id=eq.${Number(id)}`, { method: 'DELETE' });
  }

  async function aiUsage(userId, current) {
    const rows = await db(`ai_usage?select=id&user_id=eq.${userId}${usageSince(current)}`);
    const used = (rows || []).length;
    return { used, limit: aiLimit(current.offer) };
  }

  const sumupHeaders = () => {
    const key = (env.SUMUP_API_KEY || '').trim();
    if (!key || !(env.SUMUP_MERCHANT_CODE || '').trim()) throw Object.assign(new Error('config'), { code: 'not-configured' });
    return { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', Accept: 'application/json' };
  };

  async function createCheckout({ reference, amountCents, description, returnUrl, redirectUrl }) {
    const r = await f(SUMUP, { method: 'POST', headers: sumupHeaders(), body: JSON.stringify({
      checkout_reference: reference, amount: amountCents / 100, currency: 'EUR', merchant_code: env.SUMUP_MERCHANT_CODE.trim(),
      description, return_url: returnUrl, redirect_url: redirectUrl
    }) });
    const body = await r.json().catch(() => ({}));
    if (!r.ok || !body.id) throw Object.assign(new Error('sumup ' + r.status), { code: 'sumup', status: r.status });
    return body;
  }

  async function getCheckout(id) {
    const r = await f(`${SUMUP}/${encodeURIComponent(id)}`, { headers: sumupHeaders() });
    const body = await r.json().catch(() => ({}));
    if (!r.ok || !body.id) throw Object.assign(new Error('sumup ' + r.status), { code: 'sumup', status: r.status });
    return body;
  }

  /** Relit le paiement chez SumUp et active le pass s'il est payé. Idempotent. */
  async function confirmOrder(checkoutId, { userId } = {}) {
    const orders = await db(`orders?select=*&checkout_id=eq.${encodeURIComponent(checkoutId)}`);
    const order = orders && orders[0];
    if (!order) return { status: 'unknown' };
    if (userId && order.user_id !== userId) return { status: 'unknown' };
    if (order.status === 'PAID') {
      // Payée : on vérifie que le pass existe (il a pu manquer si l'écriture a échoué après le paiement).
      const w = await ensurePass(order);
      return w ? { status: 'PAID', offer: order.offer, ends_at: w.ends_at } : { status: 'PAID', offer: order.offer, alreadyActive: true };
    }
    const c = await getCheckout(checkoutId);
    const amountOk = Math.round(Number(c.amount) * 100) === order.amount_cents && c.currency === 'EUR'
      && c.checkout_reference === order.id && (!c.merchant_code || c.merchant_code === env.SUMUP_MERCHANT_CODE.trim());
    if (c.status === 'PAID' && !amountOk) { console.error('Paiement incohérent', checkoutId); return { status: 'mismatch' }; }
    if (c.status === 'FAILED' || c.status === 'EXPIRED') {
      await db(`orders?id=eq.${order.id}&status=eq.PENDING`, { method: 'PATCH', body: { status: c.status } });
      return { status: c.status };
    }
    if (c.status !== 'PAID') return { status: c.status || 'PENDING' };
    // Passage PENDING → PAID une seule fois : seul ce gagnant crée le pass.
    const won = await db(`orders?id=eq.${order.id}&status=eq.PENDING`, { method: 'PATCH', body: { status: 'PAID', paid_at: new Date().toISOString() }, prefer: 'return=representation' });
    if (!won || !won.length) return { status: 'PAID', offer: order.offer, alreadyActive: true };
    const w = await ensurePass(order);
    return w ? { status: 'PAID', offer: order.offer, ends_at: w.ends_at } : { status: 'PAID', offer: order.offer };
  }

  /** Crée le pass d'une commande payée s'il n'existe pas encore. Renvoie sa période, ou null s'il existait déjà. */
  async function ensurePass(order) {
    if (!order.user_id) return null;
    const has = await db(`passes?select=id&order_id=eq.${order.id}`);
    if (has && has.length) return null;
    const existing = await db(`passes?select=offer,starts_at,ends_at&user_id=eq.${order.user_id}`);
    const w = passWindow(existing || [], order.offer, new Date());
    try {
      await db('passes', { method: 'POST', body: { user_id: order.user_id, offer: order.offer, order_id: order.id, ...w }, prefer: 'return=minimal' });
    } catch (e) {
      if (e.status === 409) return null; // créé au même moment par une autre confirmation (order_id unique)
      throw e;
    }
    return w;
  }

  async function startOrder(user, offer, siteUrl) {
    const o = OFFERS[offer];
    const rows = await db('orders', { method: 'POST', body: { user_id: user.id, email: user.email, offer, amount_cents: o.amountCents }, prefer: 'return=representation' });
    const order = rows[0];
    const c = await createCheckout({ reference: order.id, amountCents: o.amountCents, description: `XMS.CREAT — pass ${o.name} 30 jours`,
      returnUrl: `${siteUrl}/api/paiement/rappel`, redirectUrl: `${siteUrl}/#compte` });
    await db(`orders?id=eq.${order.id}`, { method: 'PATCH', body: { checkout_id: c.id } });
    return { checkoutId: c.id, amountCents: o.amountCents };
  }

  return { getUser, db, authAdmin, plan, aiUsage, reserveAi, releaseAi, createCheckout, getCheckout, confirmOrder, startOrder };
}
