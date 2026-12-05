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

const apps = [
  { id: 'a1', company: 'Decathlon', job_title: 'Vendeuse', status: 'envoyee', follow_up_on: '2026-12-03' },
  { id: 'a2', company: 'Fnac', job_title: null, status: 'envoyee', follow_up_on: '2026-12-08' },
  { id: 'a3', company: 'Zara', status: 'refus', follow_up_on: '2026-12-01' }
];
test('parcours : étapes faites et prochaine étape', () => {
  const h = w({ name: 'Léa', resumes, letters: [], thumbs: {}, applications: [], today: '2026-12-04' });
  assert.match(h, /1 étape sur 4/);
  assert.match(h, /class="is-next"[^]*?data-act="new-letter">Écrire une lettre/);
  assert.match(h, /Prochaine étape : une lettre de motivation/);
});
test('à faire : relances en retard, de la semaine, candidatures closes ignorées', () => {
  const h = w({ name: '', resumes, letters, thumbs: {}, applications: apps, plan: { offer: 'pro' }, today: '2026-12-04' });
  assert.match(h, /1 relance à faire aujourd’hui/);
  assert.match(h, /Fnac<\/strong><\/a><span class="ws-tag">le 08\/12/);
  assert.doesNotMatch(h, /Zara<\/strong>[^<]*<\/a><span class="ws-tag hot">/);
});
test('à faire sans Pro et sans candidature : invitation à découvrir Pro', () => {
  assert.match(w({ name: '', resumes, letters, thumbs: {}, applications: [], plan: { offer: null } }), /Découvrir Pro/);
});
test('outils : badge selon l’offre, offre affichée dans le bandeau', () => {
  const ess = w({ name: '', resumes, letters, thumbs: {}, plan: { offer: null, ai: { used: 1, limit: 3 } } });
  assert.equal((ess.match(/class="ws-badge"/g) || []).length, 4);
  assert.match(ess, /Offre Essentiel · aide IA 1\/3/);
  const pro = w({ name: '', resumes, letters, thumbs: {}, plan: { offer: 'pro', ends_at: '2026-12-25T00:00:00Z', ai: { used: 12, limit: 200 } } });
  assert.equal((pro.match(/class="ws-badge"/g) || []).length, 0);
  assert.match(pro, /Offre Pro · jusqu’au 25\/12\/2026/);
});
test('actions secondaires regroupées dans un menu', () => {
  const h = w({ name: '', resumes, letters, thumbs: {} });
  assert.equal((h.match(/<details class="ws-more">/g) || []).length, 3);
  for (const a of ['dup', 'ren', 'del']) assert.equal((h.match(new RegExp(`data-act="${a}"`, 'g')) || []).length, 3);
});
