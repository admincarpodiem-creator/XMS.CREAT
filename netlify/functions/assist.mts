import OpenAI from "openai";
import { json, makeServer } from "../lib/server.mjs";
import { allows } from "../lib/plans.mjs";

const recentCalls = new Map<string, number[]>();
const KIND: Record<string, string> = { summary: "reformulate", mission: "reformulate", letter: "letter", analysis: "analysis" };
const LIMITS: Record<string, number> = { summary: 2000, mission: 2000, letter: 6000, analysis: 8000 };

function prompt(mode: string): string {
  if (mode === "summary" || mode === "mission") {
    const what = mode === "summary" ? "une présentation professionnelle de deux ou trois phrases" : "des missions professionnelles courtes, une par ligne";
    return `Tu aides à rédiger un CV en français. Reformule le texte fourni comme ${what}. Reste fidèle aux faits, n'invente aucune compétence, aucun chiffre, diplôme ou résultat. Garde la première personne si elle est utilisée. Retourne uniquement la reformulation; pour les missions, une mission par ligne.`;
  }
  if (mode === "letter") {
    return "Tu aides à adapter une lettre de motivation ou de demande de stage en français à une annonce d'emploi ou de stage. Tu reçois la lettre puis l'annonce. Réécris la lettre pour qu'elle réponde aux attentes de l'annonce, en gardant son objet (emploi ou stage) (mots clés, missions, qualités demandées), en gardant les faits de la lettre : n'invente aucune expérience, aucun diplôme, aucun chiffre. Garde un ton sobre et professionnel, trois ou quatre paragraphes, sans formule d'appel ni signature. Sépare les paragraphes par une ligne vide. Retourne uniquement les paragraphes.";
  }
  return "Tu compares un CV (en texte) à une annonce d'emploi, en français. Réponds uniquement avec un objet JSON de la forme {\"score\": entier de 0 à 100, \"presents\": [jusqu'à 8 mots clés de l'annonce présents dans le CV], \"manquants\": [jusqu'à 8 mots clés ou compétences de l'annonce absents du CV], \"conseils\": [3 conseils concrets et courts pour adapter le CV à l'annonce, sans inventer d'expérience]}. Le score mesure l'adéquation entre le CV et l'annonce.";
}

export default async (req: Request) => {
  if (req.method !== "POST") return json({ error: "Méthode non autorisée." }, 405);
  const origin = req.headers.get("origin");
  if (!origin || origin !== new URL(req.url).origin) return json({ error: "Origine non autorisée." }, 403);
  const s = makeServer();
  try {
    const caller = await s.getUser(req);
    if (!caller) return json({ error: "Connectez-vous pour utiliser l’assistant." }, 401);
    const now = Date.now(), recent = (recentCalls.get(caller.id) || []).filter(time => now - time < 60_000);
    if (recent.length >= 8) return json({ error: "Limite temporaire atteinte. Réessayez dans une minute." }, 429);

    const body = await req.json().catch(() => null) as { mode?: unknown; text?: unknown; ad?: unknown } | null;
    const mode = String(body?.mode || "");
    if (!KIND[mode]) return json({ error: "Type de texte non pris en charge." }, 400);
    if (typeof body?.text !== "string" || body.text.trim().length < 8 || body.text.length > LIMITS[mode]) {
      return json({ error: `Le texte doit contenir entre 8 et ${LIMITS[mode].toLocaleString("fr-FR")} caractères.` }, 400);
    }
    const ad = typeof body?.ad === "string" ? body.ad.trim() : "";
    if ((mode === "letter" || mode === "analysis") && (ad.length < 30 || ad.length > 8000)) {
      return json({ error: "Collez le texte de l’annonce (au moins quelques lignes)." }, 400);
    }

    // Offre et quota. Sans clé serveur, seule la reformulation reste possible (comportement d’avant les offres).
    if (!process.env.OPENAI_BASE_URL || !process.env.OPENAI_API_KEY) {
      return json({ error: "L’assistant IA n’est pas activé pour ce site Netlify." }, 503);
    }
    let current: { offer: string | null } | null = null;
    if (process.env.SUPABASE_SECRET_KEY) {
      current = await s.plan(caller.id);
      if (!allows(current.offer, KIND[mode])) return json({ error: "upgrade", feature: KIND[mode] }, 402);
    } else if (KIND[mode] !== "reformulate") {
      return json({ error: "upgrade", feature: KIND[mode] }, 402);
    }
    // Le quota est réservé AVANT l'appel : des demandes envoyées en même temps ne peuvent pas le dépasser.
    let quota: { ok: boolean; id?: number; used: number; limit: number } | null = null;
    if (current) {
      quota = await s.reserveAi(caller.id, current, KIND[mode]);
      if (!quota.ok) return json({ error: "quota", used: quota.used, limit: quota.limit }, 402);
    }
    recent.push(now); recentCalls.set(caller.id, recent);
    try {

    const client = new OpenAI({ timeout: 30000, maxRetries: 0 });
    const user = mode === "letter" ? `LETTRE :\n${body.text.trim()}\n\nANNONCE :\n${ad}` : mode === "analysis" ? `CV :\n${body.text.trim()}\n\nANNONCE :\n${ad}` : body.text.trim();
    const completion = await client.chat.completions.create({
      model: process.env.XMS_AI_MODEL || "gpt-5.4-mini",
      max_completion_tokens: mode === "summary" || mode === "mission" ? 240 : 900,
      ...(mode === "analysis" ? { response_format: { type: "json_object" as const } } : {}),
      messages: [{ role: "system", content: prompt(mode) }, { role: "user", content: user }],
    });
    const text = completion.choices[0]?.message?.content?.trim();
    if (!text) throw new Error("réponse vide");
    const remaining = quota ? Math.max(0, quota.limit - quota.used) : null;
    if (mode === "analysis") {
      const a = JSON.parse(text) as { score?: number; presents?: string[]; manquants?: string[]; conseils?: string[] };
      const list = (x: unknown) => (Array.isArray(x) ? x.filter(v => typeof v === "string").slice(0, 8).map(v => v.slice(0, 120)) : []);
      return json({ analysis: { score: Math.max(0, Math.min(100, Math.round(Number(a.score) || 0))), presents: list(a.presents), manquants: list(a.manquants), conseils: list(a.conseils).slice(0, 3) }, remaining });
    }
    return json({ text: text.slice(0, mode === "letter" ? 6000 : 2400), remaining });
    } catch (error) {
      // L'IA n'a rien produit d'utilisable : la personne récupère son utilisation.
      if (quota?.id) await s.releaseAi(quota.id).catch(() => {});
      throw error;
    }
  } catch (error) {
    console.error("XMS AI assist failed", error);
    return json({ error: "La demande a échoué. Réessayez plus tard." }, 502);
  }
};

export const config = { path: "/api/assist", method: "POST" };
