import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadScripts } from './helpers/load.mjs';

const html = loadScripts(['assets/js/public.js']).XMS_VIEWS.publicPage();

test('promesse : la recherche d’emploi de A à Z', () => assert.ok(html.includes('Trouvez votre prochain emploi, de A à Z.')));
test('au moins deux liens vers l’inscription, un vers la connexion et un vers les offres', () => {
  assert.ok((html.match(/href="#inscription"/g) || []).length >= 2);
  assert.ok(html.includes('href="#connexion"')); assert.ok(html.includes('href="#offres"'));
});
test('les cinq étapes du parcours', () => {
  for (const t of ['Trouver mon métier', 'Créer mon CV', 'Écrire ma lettre', 'Trouver qui recrute', 'Suivre mes candidatures']) assert.ok(html.includes(t), t);
});
test('la différence : entreprises qui recrutent, sans laisser croire à un partenariat', () => {
  assert.ok(html.includes('Recrute souvent')); assert.ok(/La Bonne Boîte/.test(html));
  assert.ok(!/partenaire|recommandé par France Travail|officiel/i.test(html));
});
test('prix honnêtes', () => { assert.ok(html.includes('2,90 €')); assert.ok(/abonnement/.test(html)); });
test('aucun contenu privé ni exemple', () => {
  assert.ok(!html.includes('#espace')); assert.ok(!html.includes('#bilan')); assert.ok(!/exemple/i.test(html));
});

test('pied de page de l’accueil : liens vers les pages publiques', async () => {
  const { readFileSync } = await import('node:fs');
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  for (const href of ['/cv/', '/lettre-de-motivation/', '/entreprises-qui-recrutent/', '/guides/', '/bilan-metier/']) assert.ok(html.includes(`href="${href}"`), href);
});

test('accueil : script de mesure anonyme chargé', async () => {
  const { readFileSync } = await import('node:fs');
  assert.ok(readFileSync(new URL('../index.html', import.meta.url), 'utf8').includes('<script src="/assets/js/stats.js" defer></script>'));
});

test('offres : recherche d’entreprises réservée à Plus et Pro dans le tableau', async () => {
  const { loadScripts } = await import('./helpers/load.mjs');
  const { XMS_OFFERS } = loadScripts(['assets/js/offers.js']);
  const html = XMS_OFFERS.offersPage(false);
  const row = html.match(/<tr><th scope="row">Recherche d’entreprises[^<]*<\/th>(.*?)<\/tr>/);
  assert.ok(row, 'ligne dédiée');
  assert.match(row[1], /^<td><span class="no"/);
  assert.equal((row[1].match(/class="ok"/g) || []).length, 2);
});
