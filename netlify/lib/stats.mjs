// Mesure d'audience maison et anonyme : page vue + source d'arrivée. Ni cookie, ni adresse IP, ni compte.

const ENGINES = [['google.', 'Google'], ['bing.com', 'Bing'], ['duckduckgo.com', 'DuckDuckGo'], ['qwant.com', 'Qwant'], ['ecosia.org', 'Ecosia'], ['yahoo.', 'Yahoo']];
const SOCIAL = ['facebook.com', 'instagram.com', 'tiktok.com', 'linkedin.com', 'lnkd.in', 'x.com', 'twitter.com', 't.co', 'youtube.com', 'snapchat.com', 'pinterest.', 'whatsapp.com', 'reddit.com'];
const BOT = /bot|crawl|spider|slurp|headless|lighthouse|preview|facebookexternalhit|embedly|curl|wget|python|axios|node-fetch|monitor/i;

/** Range le site d'origine dans une source lisible. « interne » = navigation dans XMS.CREAT. */
export function classifySource(referrer, siteHost) {
  let host;
  try { host = new URL(referrer).hostname.toLowerCase().replace(/^www\./, ''); } catch { return 'Accès direct'; }
  if (!host) return 'Accès direct';
  if (host === siteHost || host.endsWith('.' + siteHost) || host.endsWith('xms-creat.netlify.app')) return 'interne';
  for (const [k, name] of ENGINES) if (host.includes(k)) return name;
  if (SOCIAL.some((k) => host === k || host.endsWith('.' + k) || (k.endsWith('.') && host.includes(k)))) return 'Réseaux sociaux';
  return host.slice(0, 80);
}

/** « #offres » → « /#offres » ; page statique sans requête ni ancre. null si refusé (dont l'admin). */
export function normalizePath(p) {
  if (typeof p !== 'string' || !p || p.length > 200 || /#admin\b/.test(p)) return null;
  let out;
  if (p.startsWith('#')) {
    const screen = p.slice(1).split(/[?&]/)[0];
    if (!/^[a-z0-9-]*$/.test(screen)) return null;
    out = screen ? '/#' + screen : '/';
  } else if (p.startsWith('/') && !p.startsWith('//')) {
    out = p.split(/[?#]/)[0];
    if (!/^[a-z0-9\-/._]*$/i.test(out)) return null;
  } else return null;
  return out;
}

export const isBot = (ua) => !ua || BOT.test(ua);

/** Enregistre une page vue. Répond toujours 204 : le navigateur n'attend rien. */
export async function recordView(server, req, siteHost = 'xms-creat.fr') {
  const done = new Response(null, { status: 204 });
  try {
    if (isBot(req.headers.get('user-agent') || '')) return done;
    const body = JSON.parse(await req.text());
    const path = normalizePath(body?.p);
    if (!path) return done;
    await server.db('page_views', { method: 'POST', body: { path, source: classifySource(String(body.r || ''), siteHost) }, prefer: 'return=minimal' });
  } catch { /* une mesure perdue n'est jamais une erreur visible */ }
  return done;
}
