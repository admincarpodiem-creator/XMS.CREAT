// Offres et paiement SumUp : démarrer un paiement, le confirmer, rappel SumUp, offre en cours.
import { json, makeServer } from "../lib/server.mjs";
import { OFFERS } from "../lib/plans.mjs";

const salesOpen = () => (process.env.SALES_OPEN || "").trim() === "true";

export default async (req: Request) => {
  const url = new URL(req.url), path = url.pathname, s = makeServer();
  try {
    // Rappel de SumUp : on ne croit pas le contenu, on relit le paiement chez SumUp.
    if (path === "/api/paiement/rappel") {
      const body = await req.json().catch(() => ({})) as { id?: string };
      if (body.id && /^[\w-]{6,80}$/.test(body.id)) await s.confirmOrder(body.id);
      return json({ ok: true });
    }

    const user = await s.getUser(req);
    if (!user) return json({ error: "Connectez-vous pour continuer." }, 401);

    if (path === "/api/mon-offre") {
      const current = await s.plan(user.id);
      const ai = await s.aiUsage(user.id, current);
      return json({ offer: current.offer, ends_at: current.ends_at, ai, salesOpen: salesOpen() });
    }

    if (req.method !== "POST") return json({ error: "Méthode non autorisée." }, 405);
    const origin = req.headers.get("origin");
    if (!origin || origin !== url.origin) return json({ error: "Origine non autorisée." }, 403);

    if (path === "/api/paiement") {
      if (!salesOpen()) return json({ error: "Les offres payantes ouvrent très bientôt." }, 503);
      const body = await req.json().catch(() => ({})) as { offer?: string };
      if (!body.offer || !(body.offer in OFFERS)) return json({ error: "Offre inconnue." }, 400);
      const started = await s.startOrder(user, body.offer, url.origin);
      return json(started);
    }

    if (path === "/api/paiement/confirmer") {
      const body = await req.json().catch(() => ({})) as { checkoutId?: string };
      if (!body.checkoutId || !/^[\w-]{6,80}$/.test(body.checkoutId)) return json({ error: "Paiement inconnu." }, 400);
      const r = await s.confirmOrder(body.checkoutId, { userId: user.id });
      return json(r);
    }
    return json({ error: "Introuvable." }, 404);
  } catch (e) {
    console.error("Paiement", e);
    const code = (e as { code?: string }).code;
    return json({ error: code === "not-configured" ? "Le paiement n’est pas encore configuré." : "Le service de paiement ne répond pas. Réessayez." }, 502);
  }
};

export const config = { path: ["/api/paiement", "/api/paiement/confirmer", "/api/paiement/rappel", "/api/mon-offre"] };
