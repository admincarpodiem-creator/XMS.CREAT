// Réception des pages vues anonymes (voir netlify/lib/stats.mjs).
import { makeServer } from "../lib/server.mjs";
import { recordView } from "../lib/stats.mjs";

export default async (req: Request) => (req.method === "POST" ? recordView(makeServer(), req) : new Response(null, { status: 405 }));

export const config = { path: "/api/v" };
