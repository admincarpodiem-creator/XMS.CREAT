import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadScripts } from './helpers/load.mjs';

const w = loadScripts(['assets/js/content.js', 'assets/js/layout.js', 'assets/js/cv.js', 'assets/js/letter.js', 'assets/js/examples.js']);
const X = w.XMS_EXAMPLES, JOBS = w.XMS_DATA.JOBS;

test('6 lettres d’exemple, 2 par niveau', () => {
  assert.equal(X.LETTERS.length, 6);
  for (const lv of ['debutant', 'intermediaire', 'confirme']) assert.equal(X.LETTERS.filter(l => l.level === lv).length, 2, lv);
});
test('chaque lettre vise un métier du catalogue et n’a aucune variable restante', () => {
  for (const l of X.LETTERS) {
    assert.ok(JOBS.some(j => j.id === l.jobId), l.id);
    assert.equal(l.paragraphs.length, 4, l.id);
    assert.ok(!l.paragraphs.join(' ').includes('{'), l.id);
  }
});
test('letterFromExample : lettre prête à modifier', () => {
  const l = X.letterFromExample(X.LETTERS[0].id);
  assert.equal(l.schemaVersion, 1); assert.equal(l.paragraphs.length, 4);
  assert.equal(l.target.jobTitle, X.LETTERS[0].role);
  assert.equal(l.templateId, 'exemple-' + X.LETTERS[0].id);
});
test('les 6 exemples de CV sont conservés et préremplis', () => {
  assert.equal(X.CV.length, 6);
  const r = X.resumeFromExample('intermediaire-admin');
  assert.equal(r.identity.firstName, 'Léa'); assert.equal(r.templateId, 'int-A'); assert.equal(r.schemaVersion, 1);
});
test('galerie filtrée par niveau', () => {
  assert.equal((X.gallery('letter', 'confirme').match(/data-use-example=/g) || []).length, 2);
  assert.equal((X.gallery('cv').match(/data-use-example=/g) || []).length, 6);
});
