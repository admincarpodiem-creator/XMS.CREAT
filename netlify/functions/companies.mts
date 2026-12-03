// Entreprises à fort potentiel d'embauche (La Bonne Boîte v2, France Travail).
// Le secret reste ici : le navigateur n'appelle que /api/entreprises.
const JSON_HEADERS = { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" };
const SUPABASE_URL = "https://nuovivnmfngkghbwhoqr.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_fLaD6dHj3xl1iIT52cd9Tw_WrfHM256";
const TOKEN_URL = "https://entreprise.francetravail.fr/connexion/oauth2/access_token?realm=%2Fpartenaire";
const LBB_URL = "https://api.francetravail.io/partenaire/labonneboite/v2/recherche";
const PAGE_SIZE = 25;
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: JSON_HEADERS });

let cached: { token: string; until: number } | null = null;
const recentCalls = new Map<string, number[]>();

async function franceTravailToken(): Promise<string> {
  if (cached && Date.now() < cached.until) return cached.token;
  const id = (process.env.FT_CLIENT_ID || "").trim(), secret = (process.env.FT_CLIENT_SECRET || "").trim();
  if (!id || !secret) throw new Error("not-configured");
  const r = await fetch(TOKEN_URL, {
    method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "client_credentials", client_id: id, client_secret: secret, scope: "api_labonneboitev2" }),
  });
  const body = await r.json().catch(() => ({})) as { access_token?: string; expires_in?: number };
  if (!r.ok || !body.access_token) throw new Error("token-refused");
  cached = { token: body.access_token, until: Date.now() + Math.max(60, (body.expires_in || 600) - 60) * 1000 };
  return cached.token;
}

export default async (req: Request) => {
  const url = new URL(req.url);
  const accessToken = req.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!accessToken) return json({ error: "login" }, 401);
  const auth = await fetch(`${SUPABASE_URL}/auth/v1/user`, { headers: { apikey: SUPABASE_PUBLISHABLE_KEY, Authorization: `Bearer ${accessToken}` } }).catch(() => null);
  const caller = auth && auth.ok ? await auth.json().catch(() => ({})) as { id?: string } : {};
  if (!caller.id) return json({ error: "login" }, 401);
  const now = Date.now(), recent = (recentCalls.get(caller.id) || []).filter(t => now - t < 60_000);
  if (recent.length >= 20) return json({ error: "rate" }, 429);
  recent.push(now); recentCalls.set(caller.id, recent);

  const romes = (url.searchParams.get("rome") || "").split(",").filter(c => /^[A-N]\d{4}$/.test(c)).slice(0, 12);
  const citycode = url.searchParams.get("citycode") || "";
  const distance = Math.min(100, Math.max(1, parseInt(url.searchParams.get("distance") || "10", 10) || 10));
  const page = Math.min(40, Math.max(1, parseInt(url.searchParams.get("page") || "1", 10) || 1));
  if (!romes.length || !/^(\d{5}|2[AB]\d{3})$/.test(citycode)) return json({ error: "params" }, 400);

  try {
    const token = await franceTravailToken();
    const q = new URLSearchParams({ citycode, distance: String(distance), page: String(page), page_size: String(PAGE_SIZE) });
    for (const r of romes) q.append("rome", r);
    const res = await fetch(`${LBB_URL}?${q}`, { headers: { Authorization: `Bearer ${token}`, Accept: "application/json" } });
    if (res.status === 401) cached = null;
    if (!res.ok) return json({ error: "upstream", status: res.status }, 502);
    const data = await res.json() as { hits?: number; items?: Record<string, unknown>[] };
    const items = (data.items || []).map(i => ({
      siret: i.siret, company_name: i.company_name, office_name: i.office_name, naf_label: i.naf_label,
      headcount_min: i.headcount_min, headcount_max: i.headcount_max, city: i.city, postcode: i.postcode,
      is_high_potential: i.is_high_potential,
    }));
    return json({ hits: data.hits || 0, page, pageSize: PAGE_SIZE, items });
  } catch (e) {
    console.error("La Bonne Boîte", e);
    return json({ error: "upstream" }, 502);
  }
};

export const config = { path: "/api/entreprises", method: "GET" };
