// Espace administrateur : contrôle d'accès, journal, membres, pages SEO. Testable sans Netlify.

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
