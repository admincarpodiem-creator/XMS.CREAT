// Audit de toutes les pages (npm run audit:pages) : erreurs, débordements, images, titres, sur toutes les pages.
import fs from 'node:fs';
import { openSite, wait } from './harness.mjs';
const sitemap = fs.readFileSync(new URL('../../sitemap.xml', import.meta.url), 'utf8');
const seo = [...sitemap.matchAll(/<loc>https:\/\/xms-creat\.fr\/([^<]*)<\/loc>/g)].map(m => m[1]).filter(Boolean);
const guest = ['', '#offres', '#bilan', '#cgv', '#mentions', '#confidentialite', '#connexion', '#inscription'];
const member = ['#espace', '#espace-cv', '#espace-lettres', '#espace-analyse', '#entreprises', '#candidatures', '#compte', '#offres', '#bilan'];
const api = async (u) => {
  if (u.pathname === '/api/mon-offre') return { body: JSON.stringify({ offer: process.env.OFFER || null, ai: { used: 0, limit: 3 }, salesOpen: true }), contentType: 'application/json' };
  return { status: 204, body: '' };
};
const out = [];
async function check(s, label, w) {
  const r = await s.page.evaluate((w) => ({
    overflow: document.documentElement.scrollWidth > w + 1 ? document.documentElement.scrollWidth : 0,
    h1: document.querySelectorAll('h1').length,
    noAlt: [...document.querySelectorAll('img')].filter(i => !i.hasAttribute('alt')).length,
    broken: [...document.querySelectorAll('img')].filter(i => i.complete && i.naturalWidth === 0 && !/fonts|google/.test(i.src)).map(i => i.src).slice(0, 3),
    unlabeled: [...document.querySelectorAll('input:not([type=hidden]),select,textarea')].filter(el => !(el.labels && el.labels.length) && !el.getAttribute('aria-label') && !el.getAttribute('aria-labelledby')).map(el => el.id || el.name || el.type).slice(0, 5),
    emptyLinks: [...document.querySelectorAll('a,button')].filter(el => !el.textContent.trim() && !el.getAttribute('aria-label') && !el.querySelector('img[alt]:not([alt=""])')).length,
    title: document.title,
    overlap: [...document.querySelectorAll('nav a, .btn, .choice')].filter(x => x.offsetParent && getComputedStyle(x).overflow === 'visible' && x.scrollWidth > x.clientWidth + 2).map(x => x.textContent.trim().slice(0, 25)).slice(0, 3)
  }), w);
  const errs = s.errors.splice(0).filter(e => !/fonts\.g|ERR_FAILED|net::/.test(String(e)));
  const issues = [];
  if (r.overflow) issues.push(`déborde (${r.overflow}px)`);
  if (r.h1 !== 1) issues.push(`${r.h1} h1`);
  if (r.overlap.length) issues.push('texte qui déborde de son bouton ou lien: ' + r.overlap.join(', '));
  if (r.noAlt) issues.push(`${r.noAlt} img sans alt`);
  if (r.broken.length) issues.push('images cassées ' + r.broken.join(','));
  if (r.unlabeled.length) issues.push('champs sans libellé: ' + r.unlabeled.join(','));
  if (r.emptyLinks) issues.push(`${r.emptyLinks} lien/bouton vide`);
  if (errs.length) issues.push('erreurs: ' + errs.slice(0, 2).join(' | '));
  if (issues.length) out.push(`${w}px ${label} — ${issues.join(' ; ')}`);
}
for (const w of [360, 1280]) {
  const vp = { width: w, height: 800 };
  let s = await openSite({ session: false, viewport: vp, api });
  for (const p of seo) { await s.go(p, 150); await check(s, '/' + p, w); }
  for (const h of guest) { await s.go(h, 500); await check(s, 'visiteur ' + (h || 'accueil'), w); }
  await s.browser.close();
  s = await openSite({ viewport: vp, api });
  for (const h of member) { await s.go(h, 700); await check(s, 'membre ' + h, w); }
  await s.browser.close();
}
console.log(`${seo.length} pages SEO + ${guest.length + member.length} écrans × 2 tailles`);
console.log(out.length ? out.join('\n') : 'Aucun problème détecté');
