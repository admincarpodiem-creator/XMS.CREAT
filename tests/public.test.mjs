import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadScripts } from './helpers/load.mjs';

const html = loadScripts(['assets/js/public.js']).XMS_VIEWS.publicPage();

test('accroche exacte de la maquette', () => assert.ok(html.includes('Le CV et la lettre qui donnent envie de vous rencontrer.')));
test('au moins deux liens vers l’inscription et un vers la connexion', () => {
  assert.ok((html.match(/href="#inscription"/g) || []).length >= 2);
  assert.ok(html.includes('href="#connexion"'));
});
test('les trois arguments', () => { for (const t of ['Guidé', 'Professionnel', 'Complet']) assert.ok(html.includes(t), t); });
test('aucun contenu privé ni exemple', () => {
  assert.ok(!html.includes('#espace')); assert.ok(!html.includes('#bilan')); assert.ok(!/exemple/i.test(html));
});
