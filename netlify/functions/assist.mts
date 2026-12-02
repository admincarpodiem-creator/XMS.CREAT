import OpenAI from "openai";

const JSON_HEADERS = { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" };
const SUPABASE_URL = "https://nuovivnmfngkghbwhoqr.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_fLaD6dHj3xl1iIT52cd9Tw_WrfHM256";
const recentCalls = new Map<string, number[]>();
const json = (body: Record<string, unknown>, status = 200) => new Response(JSON.stringify(body), { status, headers: JSON_HEADERS });

export default async (req: Request) => {
  if (req.method !== "POST") return json({ error: "Méthode non autorisée." }, 405);
  const origin = req.headers.get("origin");
  if (!origin || origin !== new URL(req.url).origin) return json({ error: "Origine non autorisée." }, 403);

  const accessToken = req.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!accessToken) return json({ error: "Connectez-vous pour utiliser l’assistant." }, 401);
  try {
    const auth = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
      headers: { apikey: SUPABASE_PUBLISHABLE_KEY, Authorization: `Bearer ${accessToken}` },
    });
    if (!auth.ok) return json({ error: "Votre session a expiré. Reconnectez-vous." }, 401);
    const caller = await auth.json() as { id?: string };
    if (!caller.id) return json({ error: "Session Supabase invalide." }, 401);
    const now = Date.now(), recent = (recentCalls.get(caller.id) || []).filter(time => now - time < 60_000);
    if (recent.length >= 8) return json({ error: "Limite temporaire atteinte. Réessayez dans une minute." }, 429);
    recent.push(now); recentCalls.set(caller.id, recent);

    const body = await req.json().catch(() => null) as { mode?: unknown; text?: unknown } | null;
    if (!body || !["summary", "mission"].includes(String(body.mode))) return json({ error: "Type de texte non pris en charge." }, 400);
    if (typeof body.text !== "string" || body.text.trim().length < 8 || body.text.length > 2000) {
      return json({ error: "Le texte doit contenir entre 8 et 2 000 caractères." }, 400);
    }
    if (!process.env.OPENAI_BASE_URL || !process.env.OPENAI_API_KEY) {
      return json({ error: "L’assistant IA n’est pas activé pour ce site Netlify." }, 503);
    }

    const client = new OpenAI({ timeout: 20000, maxRetries: 0 });
    const mode = body.mode === "summary" ? "une présentation professionnelle de deux ou trois phrases" : "des missions professionnelles courtes, une par ligne";
    const completion = await client.chat.completions.create({
      model: process.env.XMS_AI_MODEL || "gpt-5.4-mini",
      max_completion_tokens: 240,
      messages: [
        { role: "system", content: `Tu aides à rédiger un CV en français. Reformule le texte fourni comme ${mode}. Reste fidèle aux faits, n'invente aucune compétence, aucun chiffre, diplôme ou résultat. Garde la première personne si elle est utilisée. Retourne uniquement la reformulation; pour les missions, une mission par ligne.` },
        { role: "user", content: body.text.trim() },
      ],
    });
    const text = completion.choices[0]?.message?.content?.trim();
    if (!text) return json({ error: "Aucune proposition reçue. Réessayez." }, 502);
    return json({ text: text.slice(0, 2400) });
  } catch (error) {
    console.error("XMS AI assist failed", error);
    return json({ error: "La reformulation a échoué. Réessayez plus tard." }, 502);
  }
};

export const config = { path: "/api/assist", method: "POST" };


