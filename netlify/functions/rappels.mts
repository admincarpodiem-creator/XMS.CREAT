// Désinscription des rappels de relance : page avec bouton (GET), arrêt effectif (POST).
import { makeServer } from "../lib/server.mjs";
import { stopFollowups, stopPage, validSig } from "../lib/followups.mjs";

const page = (html: string, status = 200) => new Response(html, { status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });

export default async (req: Request) => {
  const url = new URL(req.url), uid = url.searchParams.get("u") || "", sig = url.searchParams.get("s") || "";
  const secret = (process.env.SUPABASE_SECRET_KEY || "").trim();
  if (!secret || !validSig(secret, uid, sig)) return page(stopPage({ error: true }), 400);
  if (req.method === "GET") return page(stopPage({ uid, sig }));
  if (req.method !== "POST") return new Response(null, { status: 405 });
  try { await stopFollowups({ db: makeServer().db, secret, uid, sig }); return page(stopPage({ done: true })); }
  catch { return page(stopPage({ error: true }), 500); }
};

export const config = { path: "/api/rappels/stop" };
