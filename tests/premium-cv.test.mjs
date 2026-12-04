import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadScripts } from './helpers/load.mjs';

const w = loadScripts(['assets/js/content.js', 'assets/js/cv.js', 'assets/js/letter.js', 'assets/js/examples.js']);
const { cvHtml, orderFor, themed, tint, TEMPLATES } = { ...w.XMS_CV, TEMPLATES: w.XMS_DATA.TEMPLATES };
const plain = x => JSON.parse(JSON.stringify(x));
const sample = () => ({ ...w.XMS_EXAMPLES.resumeFromExample('confirme-management') });

test('modèles premium : 6 par niveau, marqués premium, mises en page D à I', () => {
  for (const lv of ['debutant', 'intermediaire', 'confirme']) {
    const p = TEMPLATES.filter(t => t.level === lv && t.premium);
    assert.deepEqual(plain(p.map(t => t.layout).sort()), ['D', 'E', 'F', 'G', 'H', 'I']);
    assert.deepEqual(plain(p.map(t => t.name).sort()), ['Atout', 'Horizon', 'Parcours', 'Signature', 'Éclat', 'Épure'].sort());
  }
  assert.equal(TEMPLATES.filter(t => !t.premium).length, 12);
  assert.ok(new Set(TEMPLATES.map(t => t.id)).size === TEMPLATES.length);
});

test('rendu premium : chaque mise en page affiche nom, expériences et sections', () => {
  const r = sample(); r.identity.phone = '06 00 00 00 00';
  for (const id of ['con-P1', 'con-P2', 'con-P3', 'con-P4', 'con-P5', 'con-P6']) {
    const h = cvHtml(r, TEMPLATES.find(t => t.id === id));
    assert.match(h, /Maya Lefèvre/); assert.match(h, /Responsable de magasin/); assert.match(h, /Compétences/);
    assert.match(h, new RegExp(`L-${TEMPLATES.find(t => t.id === id).layout}`));
  }
  assert.match(cvHtml(r, TEMPLATES.find(t => t.id === 'con-P1')), /class="p-when">02\/2019/);  // dates en colonne
  assert.match(cvHtml(r, TEMPLATES.find(t => t.id === 'con-P2')), /class="p-mono">ML</);      // monogramme
  assert.match(cvHtml(r, TEMPLATES.find(t => t.id === 'con-P3')), /class="p-wins"/);          // réalisations en cartes
  assert.match(cvHtml(r, TEMPLATES.find(t => t.id === 'con-P2')), /class="p-dots"/);          // langues en pastilles
});

test('rendu premium : texte du CV échappé', () => {
  const r = sample(); r.identity.firstName = '<b>X'; r.summary = '<script>'; r.achievements = ['<i>y</i>'];
  for (const id of ['con-P1', 'con-P2', 'con-P3', 'con-P4', 'con-P5', 'con-P6']) {
    const h = cvHtml(r, TEMPLATES.find(t => t.id === id));
    assert.ok(!h.includes('<b>X') && !h.includes('<script>') && !h.includes('<i>y'), id);
  }
});

test('personnalisation : couleur (teinte calculée), police, ordre, rubriques masquées', () => {
  assert.equal(tint('#000000'), '#dbdbdb'); assert.equal(tint('#ffffff'), '#ffffff');
  const t = TEMPLATES.find(x => x.id === 'con-A');
  const r = sample();
  r.custom = { c1: '#0e7c66', font: 'douce', order: ['skills', 'experiences', 'inconnu', 'skills'], hidden: ['interests', 'qualities'] };
  const th = themed(t, r);
  assert.equal(th.c1, '#0e7c66'); assert.equal(th.c2, tint('#0e7c66')); assert.match(th.font, /Nunito/);
  const o = orderFor(r);
  assert.deepEqual(plain(o.slice(0, 2)), ['skills', 'experiences']);
  assert.ok(!o.includes('interests') && !o.includes('qualities') && !o.includes('inconnu'));
  assert.equal(orderFor(r, { withHidden: true }).length, 9);
  const h = cvHtml(r, t);
  assert.match(h, /--c1:#0e7c66/); assert.match(h, /font-family:Nunito/); assert.doesNotMatch(h, /Qualités/);
  assert.ok(h.indexOf('Compétences') < h.indexOf('Expérience professionnelle'));
});

test('personnalisation : valeurs invalides ignorées', () => {
  const t = TEMPLATES.find(x => x.id === 'int-A'), r = sample();
  r.custom = { c1: 'red;background:url(x)', font: 'comic', order: 'pas une liste', hidden: null };
  const th = themed(t, r);
  assert.equal(th.c1, t.c1); assert.equal(th.font, '');
  assert.deepEqual(plain(orderFor(r)), plain(orderFor({ ...r, custom: undefined })));
  assert.doesNotMatch(cvHtml(r, t), /url\(x\)/);
});

test('nouveaux modèles : icônes de contact et de rubrique, initiales sans photo, photo ronde avec photo', () => {
  const r = sample(); r.identity.phone = '06 00 00 00 00'; r.identity.email = 'm@x.fr';
  const g = cvHtml(r, TEMPLATES.find(t => t.id === 'con-P4'));
  assert.match(g, /class="p-ct"><i class="p-ico"><svg/); assert.match(g, /<h4><i class="p-ico"><svg/); assert.match(g, /p-av-ini">ML</);
  const h = cvHtml({ ...r, identity: { ...r.identity, showPhoto: true, photoDataUrl: 'data:image/png;base64,AAAA' } }, TEMPLATES.find(t => t.id === 'con-P5'));
  assert.match(h, /class="p-av"><img class="photo"/); assert.doesNotMatch(h, /p-av-ini/);
  const i = cvHtml(r, TEMPLATES.find(t => t.id === 'con-P6'));
  assert.match(i, /L-I/); assert.match(i, /06 00 00 00 00<b aria-hidden="true"><\/b>m@x\.fr/);
});
