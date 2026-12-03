// Recherche d'entreprises (La Bonne Boîte) : réservée aux offres Plus et Pro.
import { allows } from './plans.mjs';

export async function companiesAccess(server, req) {
  const user = await server.getUser(req);
  if (!user) return { ok: false, status: 401, body: { error: 'login' } };
  const current = await server.plan(user.id);
  if (!allows(current.offer, 'companies')) return { ok: false, status: 402, body: { error: 'upgrade', feature: 'companies' } };
  return { ok: true, userId: user.id };
}
