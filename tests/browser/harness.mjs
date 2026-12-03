/* Lance le vrai site dans Chrome sans écran, avec un faux Supabase. Nécessite Playwright (variable PLAYWRIGHT_MODULE). */
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const stub = fs.readFileSync(new URL('./supabase-stub.js', import.meta.url), 'utf8');
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
export const wait = ms => new Promise(r => setTimeout(r, ms));
export async function openSite({ session = true, db = { resumes: [], cover_letters: [] }, delay = 10, authDelay = 30, viewport, api } = {}) {
  const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  const ctx = await browser.newContext(viewport ? { viewport } : {});
  await ctx.route('**/*', async r => {
    const u = new URL(r.request().url());
    if (u.hostname === 'cdn.jsdelivr.net') return r.fulfill({ body: stub, contentType: 'text/javascript' });
    if (!api && u.pathname === '/api/v') return r.fulfill({ status: 204, body: '' }); // mesure anonyme : ignorée par défaut
    if (!api && u.hostname === 'xms.test' && u.pathname.startsWith('/api/')) return r.fulfill({ status: 404, contentType: 'application/json', body: '{}' }); // pas de serveur : comme un compte sans offre
    if (api && (u.hostname.endsWith('.api.gouv.fr') || u.hostname === 'gateway.sumup.com' || u.pathname.startsWith('/api/'))) return r.fulfill(await api(u, r.request()));
    if (u.hostname !== 'xms.test') return r.fulfill({ body: '' });
    const p = path.join(ROOT, u.pathname.endsWith('/') ? u.pathname + 'index.html' : u.pathname);
    r.fulfill({ body: fs.readFileSync(p), contentType: ({ js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', png: 'image/png', json: 'application/json', xml: 'application/xml', txt: 'text/plain' })[p.split('.').pop()] || 'text/html' });
  });
  const page = await ctx.newPage();
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(`window.__SESSION=${typeof session === 'object' && session ? JSON.stringify(session) : session ? "{access_token:'t',user:{id:'u',email:'a@b.c',user_metadata:{first_name:'Léa'}}}" : 'null'};window.__DB=${JSON.stringify(db)};window.__DELAY=${delay};window.__AUTHDELAY=${authDelay};`);
  return { browser, page, errors, go: async (hash, ms = 500) => { await page.goto('http://xms.test/' + hash); await wait(ms); } };
}
