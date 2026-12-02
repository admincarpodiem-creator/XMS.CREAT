import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadScripts } from './helpers/load.mjs';

const w = loadScripts(['assets/js/layout.js', 'assets/js/workspace.js']).XMS_VIEWS.workspace;
const resumes = [{ id: 'r1', title: 'CV assistante', updated_at: '2026-11-28T10:00:00Z', level: 'intermediaire' }, { id: 'r2', title: 'CV court', updated_at: '2026-11-20T10:00:00Z' }];
const letters = [{ id: 'l1', title: 'Lettre Durand', updated_at: '2026-12-01T10:00:00Z' }];

test('un article par document, avec le bon type', () => {
  const h = w({ name: 'Léa', resumes, letters, thumbs: {} });
  assert.equal((h.match(/<article /g) || []).length, 3);
  assert.equal((h.match(/data-kind="cv"/g) || []).length, 2);
  assert.equal((h.match(/data-kind="letter"/g) || []).length, 1);
  assert.ok(h.includes('Modifié le 28/11/2026'));
  assert.ok(h.includes('Bonjour Léa'));
});
test('titre et prénom échappés', () => {
  const h = w({ name: '<i>', resumes: [{ id: 'x', title: '<b>&"x', updated_at: '2026-11-28T10:00:00Z' }], letters: [], thumbs: {} });
  assert.ok(h.includes('&lt;b&gt;&amp;&quot;x')); assert.ok(!h.includes('<b>&"x')); assert.ok(!h.includes('<i>'));
});
test('espace vide : phrase d’accueil et deux boutons', () => {
  const h = w({ name: '', resumes: [], letters: [], thumbs: {} });
  assert.ok(h.includes('Votre espace est prêt. Commencez par votre CV.'));
  assert.ok(h.includes('data-act="new-cv"')); assert.ok(h.includes('data-act="new-letter"'));
  assert.match(h, /<h1>Bonjour<\/h1>/);
});
test('vignette fournie utilisée, sinon vignette neutre', () => {
  const h = w({ name: '', resumes, letters: [], thumbs: { r1: '<div class="page">VIGNETTE</div>' } });
  assert.ok(h.includes('VIGNETTE')); assert.ok(h.includes('thumb-blank'));
});
