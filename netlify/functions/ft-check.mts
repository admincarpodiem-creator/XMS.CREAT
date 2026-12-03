// Diagnostic temporaire : vérifie l'accès La Bonne Boîte. Ne renvoie jamais le secret. À supprimer.
const TOKEN = "https://entreprise.francetravail.fr/connexion/oauth2/access_token?realm=%2Fpartenaire";
const API = "https://api.francetravail.io/partenaire/labonneboite/v2/recherche";
const out = (b: unknown) => new Response(JSON.stringify(b, null, 2), { headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });

export default async () => {
  const rawId = process.env.FT_CLIENT_ID || "", rawSecret = process.env.FT_CLIENT_SECRET || "";
  const id = rawId.trim(), secret = rawSecret.trim();
  const report: Record<string, unknown> = { idPresent: !!id, idPrefix: id.slice(0, 4), secretPresent: !!secret, secretLength: secret.length, idLength: id.length, idHadSpaces: rawId !== id, secretHadSpaces: rawSecret !== secret, idMatchesChat: id === "PAR_xmscreat_41a2974ed24090f7774ce1613c1602b2c10f011eba4f7ae93825aae2b38e3d05" };
  if (!id || !secret) return out(report);
  let token = "";
  for (const scope of ["api_labonneboitev2 search office", "api_labonneboitev2"]) {
    const r = await fetch(TOKEN, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ grant_type: "client_credentials", client_id: id, client_secret: secret, scope }) });
    const body = await r.json().catch(() => ({})) as Record<string, string>;
    report["token[" + scope + "]"] = { status: r.status, error: body.error, description: body.error_description, granted: body.scope };
    if (r.ok && body.access_token && !token) token = body.access_token;
  }
  if (token) {
    for (const qs of ["rome=F1602&citycode=69123&distance=10&page=1&page_size=3", "job=F1602&location=69123&page=1&page_size=3", "rome=F1602&department=69&page=1&page_size=3"]) {
      const r = await fetch(API + "?" + qs, { headers: { Authorization: "Bearer " + token, Accept: "application/json" } });
      report["search?" + qs] = { status: r.status, sample: (await r.text()).slice(0, 600) };
    }
  }
  return out(report);
};
export const config = { path: "/api/ft-check" };
