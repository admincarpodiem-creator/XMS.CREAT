// Chaque matin : e-mail aux clients Pro qui ont une relance prévue ce jour-là.
import nodemailer from "nodemailer";
import { makeServer } from "../lib/server.mjs";
import { runFollowups } from "../lib/followups.mjs";

export default async () => {
  const { SMTP_HOST, SMTP_USER, SMTP_PASS } = process.env;
  const secret = (process.env.SUPABASE_SECRET_KEY || "").trim();
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS || !secret) { console.log("rappels : smtp non configuré, aucun envoi"); return; }
  const port = Number(process.env.SMTP_PORT || 465);
  const mail = nodemailer.createTransport({ host: SMTP_HOST, port, secure: port === 465, auth: { user: SMTP_USER, pass: SMTP_PASS } });
  const s = makeServer();
  await runFollowups({ db: s.db, secret, send: m => mail.sendMail({ from: `XMS.CREAT <${SMTP_USER}>`, ...m }) });
};

export const config = { schedule: "0 7 * * *" };
