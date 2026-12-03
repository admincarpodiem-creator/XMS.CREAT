import { test } from 'node:test';
import assert from 'node:assert/strict';
import { classifySource, normalizePath, isBot, recordView } from '../netlify/lib/stats.mjs';

const SITE = 'xms-creat.fr';
test('sources : direct, moteurs, réseaux, interne, autre site', () => {
  assert.equal(classifySource('', SITE), 'Accès direct');
  assert.equal(classifySource('https://www.google.fr/', SITE), 'Google');
  assert.equal(classifySource('https://www.google.com/search?q=cv', SITE), 'Google');
  assert.equal(classifySource('https://www.bing.com/', SITE), 'Bing');
  assert.equal(classifySource('https://duckduckgo.com/', SITE), 'DuckDuckGo');
  assert.equal(classifySource('https://l.facebook.com/l.php', SITE), 'Réseaux sociaux');
  assert.equal(classifySource('https://www.tiktok.com/@x', SITE), 'Réseaux sociaux');
  assert.equal(classifySource('https://t.co/abc', SITE), 'Réseaux sociaux');
  assert.equal(classifySource('https://xms-creat.fr/cv/', SITE), 'interne');
  assert.equal(classifySource('https://www.xms-creat.fr/', SITE), 'interne');
  assert.equal(classifySource('https://www.francetravail.fr/emploi', SITE), 'francetravail.fr');
  assert.equal(classifySource('pas une url', SITE), 'Accès direct');
});

test('chemins : écran de l’application, page statique, refus', () => {
  assert.equal(normalizePath('#offres'), '/#offres');
  assert.equal(normalizePath('#'), '/');
  assert.equal(normalizePath('/cv/vendeur/?utm=x#haut'), '/cv/vendeur/');
  assert.equal(normalizePath('/'), '/');
  assert.equal(normalizePath('#paiement-plus?checkout=1'), '/#paiement-plus');
  for (const bad of ['', 'http://evil', 'x'.repeat(10), '/' + 'a'.repeat(201), 42, '#admin', '/#admin']) assert.equal(normalizePath(bad), null, String(bad));
});

test('robots reconnus', () => {
  for (const ua of ['Googlebot/2.1', 'Mozilla/5.0 (compatible; bingbot/2.0)', 'HeadlessChrome/120', 'Chrome-Lighthouse', 'facebookexternalhit/1.1', '']) assert.equal(isBot(ua), true, ua);
  assert.equal(isBot('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Safari/604.1'), false);
});

const human = 'Mozilla/5.0 (Windows NT 10.0) Chrome/131 Safari/537.36';
const beacon = (body, ua = human) => new Request('https://xms-creat.fr/api/v', { method: 'POST', headers: { 'user-agent': ua, 'content-type': 'application/json' }, body: typeof body === 'string' ? body : JSON.stringify(body) });
function fakeServer() { const rows = []; return { rows, db: async (path, opts) => { assert.equal(path, 'page_views'); rows.push(opts.body); } }; }

test('enregistrement : page et source, rien d’autre', async () => {
  const s = fakeServer();
  const r = await recordView(s, beacon({ p: '/cv/vendeur/', r: 'https://www.google.fr/' }));
  assert.equal(r.status, 204);
  assert.deepEqual(s.rows, [{ path: '/cv/vendeur/', source: 'Google' }]);
});

test('enregistrement refusé : robot, page admin, corps invalide — toujours 204', async () => {
  const s = fakeServer();
  for (const req of [beacon({ p: '/cv/', r: '' }, 'Googlebot'), beacon({ p: '#admin', r: '' }), beacon('{pas du json'), beacon({ r: '' })]) assert.equal((await recordView(s, req)).status, 204);
  assert.equal(s.rows.length, 0);
});

test('panne de la base : 204 quand même', async () => {
  const s = { db: async () => { throw new Error('down'); } };
  assert.equal((await recordView(s, beacon({ p: '/', r: '' }))).status, 204);
});
