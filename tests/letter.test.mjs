import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadScripts } from './helpers/load.mjs';

const w = loadScripts(['assets/js/content.js', 'assets/js/layout.js', 'assets/js/cv.js', 'assets/js/letter.js']);
const { buildLetter, letterHtml } = w.XMS_LETTER;
const resume = () => JSON.parse(readFileSync(new URL('./fixtures/cv-reference.json', import.meta.url), 'utf8'));

test('buildLetter remplace toutes les variables', () => {
  const l = buildLetter(resume(), { jobTitle: 'Assistante de gestion', company: 'Cabinet Durand' }, 'i1');
  const text = l.paragraphs.join(' ');
  assert.ok(text.includes('Assistante de gestion')); assert.ok(text.includes('Cabinet Durand'));
  assert.ok(!text.includes('{')); assert.equal(l.schemaVersion, 1);
});
test('letterHtml sans CV : pas d’erreur, coordonnées de la lettre utilisées', () => {
  const l = { schemaVersion: 1, level: 'debutant', target: { jobTitle: 'Vendeur', company: '' }, templateId: 'd1', paragraphs: ['Bonjour.'], sender: { firstName: 'Sami', lastName: 'Benali', city: 'Nantes' } };
  const h = letterHtml(l, null);
  assert.ok(h.includes('Sami Benali')); assert.ok(h.includes('Vendeur'));
  assert.doesNotThrow(() => letterHtml({ ...l, sender: undefined }, null));
});
test('lettre enregistrée avant la refonte : ses 4 paragraphes s’affichent', () => {
  const old = { schemaVersion: 1, level: 'debutant', target: { jobTitle: 'Vendeur', company: 'Boulangerie Paul' }, templateId: 'd1', paragraphs: ['Un.', 'Deux.', 'Trois.', 'Quatre.'] };
  const h = letterHtml(old, resume());
  for (const p of old.paragraphs) assert.ok(h.includes(`<p>${p}</p>`), p);
});
test('paragraphe dangereux échappé', () => {
  const l = { schemaVersion: 1, level: 'debutant', target: { jobTitle: 'x', company: '' }, templateId: 'd1', paragraphs: ['<script>alert(1)</script>'] };
  const h = letterHtml(l, resume());
  assert.ok(!h.includes('<script>')); assert.ok(h.includes('&lt;script&gt;'));
});

test('lettre préparée pour une entreprise trouvée', () => {
  const { freshLetter } = w.XMS_LETTER;
  const withCv = freshLetter(resume(), { jobTitle: 'Électricien', company: 'ELEC 69' });
  assert.equal(withCv.target.company, 'ELEC 69'); assert.equal(withCv.target.jobTitle, 'Électricien');
  assert.ok(withCv.paragraphs.join(' ').includes('ELEC 69'));
  const noCv = freshLetter(null, { jobTitle: 'Électricien', company: 'ELEC 69' });
  assert.equal(noCv.target.company, 'ELEC 69');
  assert.ok(letterHtml(noCv, null).includes('ELEC 69'));
  assert.equal(freshLetter(resume()).target.company, '');
});

test('lettre de stage construite à partir du CV : formation, période, objet', () => {
  const r = resume();
  for (const id of ['s1', 's2']) {
    const l = buildLetter(r, { jobTitle: 'Assistante de gestion', company: 'Cabinet Durand', period: 'du 6 janvier au 28 février 2027' }, id, 'stage');
    const text = l.paragraphs.join(' ');
    assert.equal(l.kind, 'stage'); assert.equal(l.templateId, id);
    assert.ok(!text.includes('{'), id); assert.ok(text.includes('Cabinet Durand'), id);
    assert.ok(text.includes('stage du 6 janvier au 28 février 2027'), id);
    assert.match(letterHtml(l, r), /demande de stage – Assistante de gestion \(du 6 janvier au 28 février 2027\)/);
  }
});
test('lettre de stage sans période : pas d’espace en trop', () => {
  const l = buildLetter(resume(), { jobTitle: 'Vendeur', company: 'ACME' }, 's1', 'stage');
  assert.match(l.paragraphs[0], /un stage\. /);
  assert.match(letterHtml(l, null), /<div class="obj">Objet.: demande de stage – Vendeur<\/div>/);
  assert.ok(l.paragraphs.join(' ').includes('mon expérience d’assistante'));
});
test('lettre d’emploi : inchangée (pas de type, objet « candidature »)', () => {
  const l = buildLetter(resume(), { jobTitle: 'Vendeur', company: 'ACME' }, 'i1');
  assert.equal(l.kind, undefined);
  assert.match(letterHtml(l, null), /candidature au poste de Vendeur/);
});
test('nouvelle lettre de stage sans CV', () => {
  const l = w.XMS_LETTER.freshLetter(null, {}, 'stage');
  assert.equal(l.kind, 'stage'); assert.equal(l.templateId, 's1'); assert.equal(l.target.period, '');
});
