import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadScripts } from './helpers/load.mjs';

const w = loadScripts(['assets/js/content.js', 'assets/js/layout.js', 'assets/js/cv.js']);
const ref = readFileSync(new URL('./fixtures/cv-reference.html', import.meta.url), 'utf8');
const resume = () => JSON.parse(readFileSync(new URL('./fixtures/cv-reference.json', import.meta.url), 'utf8'));

test('le rendu du CV est identique à l’ancienne version', () => {
  const r = resume();
  assert.equal(w.XMS_CV.cvHtml(r, w.XMS_CV.tplFor(r)), ref);
});
test('modèle vide ou inconnu : premier modèle du niveau', () => {
  for (const id of ['', 'inconnu']) {
    const r = resume(); r.templateId = id;
    const t = w.XMS_CV.tplFor(r);
    assert.equal(t.id, w.XMS_DATA.TEMPLATES.find(x => x.level === r.level).id);
    assert.ok(w.XMS_CV.cvHtml(r, t).startsWith('<div class="page'));
  }
});
