// Espace administrateur : membres et pages SEO. Réservé aux comptes dont app_metadata.role vaut « admin ».
import { makeServer } from "../lib/server.mjs";
import { makeGitHub } from "../lib/github.mjs";
import { route } from "../lib/admin-routes.mjs";

export default async (req: Request) => {
  const token = (process.env.GITHUB_TOKEN || "").trim();
  return route(req, { server: makeServer(), gh: token ? makeGitHub({ fetch, token }) : null });
};

export const config = { path: "/api/admin/*" };
