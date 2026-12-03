// Chaque matin : rappels de relance (Pro) et message 3 jours avant la fin d’un pass.
import nodemailer from "nodemailer";
import { makeServer } from "../lib/server.mjs";
import { runFollowups, runPassReminders } from "../lib/followups.mjs";

export default async () => {
  const { SMTP_HOST, SMTP_USER, SMTP_PASS } = process.env;
  const secret = (process.env.SUPABASE_SECRET_KEY || "").trim();
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS || !secret) { console.log("rappels : smtp non configuré, aucun envoi"); return; }
  const port = Number(process.env.SMTP_PORT || 465);
  const mail = nodemailer.createTransport({ host: SMTP_HOST, port, secure: port === 465, auth: { user: SMTP_USER, pass: SMTP_PASS } });
  const s = makeServer();
  const send = (m: object) => mail.sendMail({ from: `XMS.CREAT <${SMTP_USER}>`, ...m });
  // Chaque envoi est indépendant : une panne de l'un n'empêche pas l'autre.
  await runFollowups({ db: s.db, secret, send }).catch(e => console.log("rappels : échec", e?.message));
  await runPassReminders({ db: s.db, secret, send }).catch(e => console.log("fins de pass : échec", e?.message));
};

export const config = { schedule: "0 7 * * *" };
