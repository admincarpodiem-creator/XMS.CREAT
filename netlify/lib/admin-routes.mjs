// Routage de /api/admin/… : contrôle d'accès, contrôle d'origine, puis l'action demandée.
import { json } from './server.mjs';
import { adminGate, setTestPlan, trafficStats, listMembers, getMember, givePass, refundOrder, setBlocked, deleteMember, seoState, previewPage, publishSeo, restoreSeo, seoHistory } from './admin.mjs';

const out = (r) => json(r.body, r.status);

export async function route(req, { server, gh }) {
  const url = new URL(req.url);
  const path = url.pathname.replace(/\/+$/, '');
  const m = req.method;
  try {
    const gate = await adminGate(server, req);
    if (!gate.ok) return json(gate.body, gate.status);
    const admin = gate.admin;
    if (m !== 'GET') {
      const origin = req.headers.get('origin');
      if (!origin || origin !== url.origin) return json({ error: 'Origine non autorisée.' }, 403);
    }
    const body = m === 'POST' ? await req.json().catch(() => ({})) : {};
    let p;

    if (path === '/api/admin/trafic' && m === 'GET') return out(await trafficStats(server, url.searchParams.get('jours')));
    if (path === '/api/admin/mon-acces' && m === 'POST') return out(await setTestPlan(server, admin, body.offer));
    if (path === '/api/admin/membres' && m === 'GET') return out(await listMembers(server, url.searchParams.get('q') || '', url.searchParams.get('page') || 1));
    if ((p = path.match(/^\/api\/admin\/membres\/([^/]+)$/))) {
      if (m === 'GET') return out(await getMember(server, p[1]));
      if (m === 'DELETE') return out(await deleteMember(server, admin, p[1]));
    }
    if ((p = path.match(/^\/api\/admin\/membres\/([^/]+)\/pass$/)) && m === 'POST') return out(await givePass(server, admin, p[1], body.offer, body.days ?? 30));
    if ((p = path.match(/^\/api\/admin\/membres\/([^/]+)\/bloquer$/)) && m === 'POST') return out(await setBlocked(server, admin, p[1], body.blocked === true));
    if ((p = path.match(/^\/api\/admin\/commandes\/([^/]+)\/rembourser$/)) && m === 'POST') return out(await refundOrder(server, admin, decodeURIComponent(p[1])));

    if (path === '/api/admin/seo' || path.startsWith('/api/admin/seo/')) {
      if (!gh) return json({ error: 'Publication non configurée.' }, 503);
      if (path === '/api/admin/seo' && m === 'GET') return out(await seoState(gh));
      if (path === '/api/admin/seo/apercu' && m === 'POST') return out(await previewPage(gh, body.file, String(body.content ?? ''), String(body.path ?? '')));
      if (path === '/api/admin/seo/publier' && m === 'POST') return out(await publishSeo(server, gh, admin, body.file, String(body.content ?? ''), body.sha));
      if (path === '/api/admin/seo/historique' && m === 'GET') return out(await seoHistory(gh, url.searchParams.get('file') || ''));
      if (path === '/api/admin/seo/restaurer' && m === 'POST') return out(await restoreSeo(server, gh, admin, body.file, String(body.commit ?? ''), body.sha));
    }
    return json({ error: 'Introuvable.' }, 404);
  } catch (e) {
    console.error('Admin', e);
    return json({ error: e.code === 'not-configured' ? 'La clé serveur Supabase manque.' : 'L’action a échoué. Réessayez.' }, 502);
  }
}
