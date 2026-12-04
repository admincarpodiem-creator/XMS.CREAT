import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadScripts } from './helpers/load.mjs';

const w = loadScripts(['assets/js/content.js', 'assets/js/cv.js', 'assets/js/letter.js', 'assets/js/examples.js']);
const { cvHtml, orderFor, themed, tint, TEMPLATES } = { ...w.XMS_CV, TEMPLATES: w.XMS_DATA.TEMPLATES };
const plain = x => JSON.parse(JSON.stringify(x));
const sample = () => ({ ...w.XMS_EXAMPLES.resumeFromExample('confirme-management') });

test('modèles premium : 10 par niveau, marqués premium, mises en page D à M', () => {
  for (const lv of ['debutant', 'intermediaire', 'confirme']) {
    const p = TEMPLATES.filter(t => t.level === lv && t.premium);
    assert.deepEqual(plain(p.map(t => t.layout).sort()), ['D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M']);
    assert.deepEqual(plain(p.map(t => t.name).sort()), ['Angle', 'Atout', 'Clarté', 'Horizon', 'Mosaïque', 'Parcours', 'Signature', 'Vague', 'Éclat', 'Épure'].sort());
  }
  assert.equal(TEMPLATES.filter(t => !t.premium && !t.pro).length, 12);
  assert.ok(new Set(TEMPLATES.map(t => t.id)).size === TEMPLATES.length);
});

test('rendu premium : chaque mise en page affiche nom, expériences et sections', () => {
  const r = sample(); r.identity.phone = '06 00 00 00 00';
  for (const id of ['con-P1', 'con-P2', 'con-P3', 'con-P4', 'con-P5', 'con-P6', 'con-P7', 'con-P8', 'con-P9', 'con-P10']) {
    const h = cvHtml(r, TEMPLATES.find(t => t.id === id));
    assert.match(h, /Maya Lefèvre/); assert.match(h, /Responsable de magasin/); assert.match(h, /Compétences/);
    assert.match(h, new RegExp(`L-${TEMPLATES.find(t => t.id === id).layout}`));
  }
  assert.match(cvHtml(r, TEMPLATES.find(t => t.id === 'con-P1')), /class="p-when">02\/2019/);  // dates en colonne
  assert.match(cvHtml(r, TEMPLATES.find(t => t.id === 'con-P2')), /class="p-mono">ML</);      // monogramme
  assert.match(cvHtml(r, TEMPLATES.find(t => t.id === 'con-P3')), /class="p-wins"/);          // réalisations en cartes
  assert.match(cvHtml(r, TEMPLATES.find(t => t.id === 'con-P2')), /class="p-dots"/);          // langues en pastilles
});

const PRO_LAYOUTS = ['N', 'O', 'P', 'Q', 'R', 'S', 'U', 'V', 'W', 'X', 'Y', 'AA', 'AB', 'AC', 'AD', 'AE', 'AF', 'AG'];
test('modèles exclusifs Pro : 18 par niveau, non premium, mises en page distinctes', () => {
  for (const lv of ['debutant', 'intermediaire', 'confirme']) {
    const p = TEMPLATES.filter(t => t.level === lv && t.pro);
    assert.equal(p.length, 18);
    assert.deepEqual(plain(p.map(t => t.layout).sort()), [...PRO_LAYOUTS].sort());
    assert.ok(p.every(t => !t.premium && /^#[0-9a-f]{6}$/.test(t.c1) && /^#[0-9a-f]{6}$/.test(t.c2)));
  }
});

test('modèles exclusifs Pro : chaque mise en page affiche le CV complet, texte échappé', () => {
  const r = sample(); r.identity.phone = '06 00 00 00 00';
  const bad = sample(); bad.identity.firstName = '<b>X'; bad.summary = '<script>'; bad.achievements = ['<i>y</i>'];
  for (const t of TEMPLATES.filter(x => x.pro && x.level === 'confirme')) {
    const h = cvHtml(r, t);
    assert.match(h, new RegExp(`cv L-${t.layout} `), t.name);
    assert.match(h, /Lefèvre/, t.name); assert.match(h, /Responsable de magasin/, t.name);
    assert.match(h, /Adjointe de magasin/, t.name); assert.match(h, /Espagnol/, t.name); assert.match(h, /06 00 00 00 00/, t.name);
    const hb = cvHtml(bad, t);
    assert.ok(!hb.includes('<b>X') && !hb.includes('<script>') && !hb.includes('<i>y'), t.name);
  }
});

test('rendu premium : texte du CV échappé', () => {
  const r = sample(); r.identity.firstName = '<b>X'; r.summary = '<script>'; r.achievements = ['<i>y</i>'];
  for (const id of ['con-P1', 'con-P2', 'con-P3', 'con-P4', 'con-P5', 'con-P6', 'con-P7', 'con-P8', 'con-P9', 'con-P10']) {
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

test('Angle, Mosaïque, Vague : icônes, avatar, coordonnées et niveaux de compétences', () => {
  const r = sample(); r.identity.phone = '06 00 00 00 00'; r.identity.email = 'm@x.fr';
  const g = cvHtml(r, TEMPLATES.find(t => t.id === 'con-P4'));
  assert.match(g, /class="p-ct"><i class="p-ico"><svg/); assert.match(g, /<h4><i class="p-ico"><svg/); assert.match(g, /p-av-ini">ML</); assert.match(g, /p-corner/);
  assert.doesNotMatch(g, /p-levels/);                               // compétences sans niveau : pas de barres
  r.skillLevels = { [r.skills[0]]: 4, [r.skills[1]]: 9 };           // 9 : niveau invalide ignoré
  const g2 = cvHtml(r, TEMPLATES.find(t => t.id === 'con-P4'));
  assert.match(g2, /class="p-bar" aria-label="Très bon niveau"><b style="width:80%"/);
  assert.match(g2, /p-levels/); assert.equal((g2.match(/<b style="width:/g) || []).length, 1 + 2); // 1 compétence notée + 2 langues
  const h = cvHtml(r, TEMPLATES.find(t => t.id === 'con-P5'));
  assert.match(h, /p-shapes/); assert.match(h, /<small>E-mail<\/small><span>m@x\.fr/); assert.match(h, /class="p-stars" aria-label="Très bon niveau">★★★★<i>★<\/i>/);
  const withPhoto = { ...r, identity: { ...r.identity, showPhoto: true, photoDataUrl: 'data:image/png;base64,AAAA' } };
  assert.match(cvHtml(withPhoto, TEMPLATES.find(t => t.id === 'con-P5')), /class="p-ph"><img class="photo"/);
  const i = cvHtml(withPhoto, TEMPLATES.find(t => t.id === 'con-P6'));
  assert.match(i, /class="p-av"><img class="photo"/); assert.match(i, /p-dots sq/);
  assert.equal(w.XMS_CV.skillLevel({ skillLevels: { a: 3 } }, 'a'), 3);
  assert.equal(w.XMS_CV.skillLevel({ skillLevels: { a: '3' } }, 'a'), 0);
  assert.equal(w.XMS_CV.skillLevel({}, 'a'), 0);
});

test('Clarté : présentation encadrée, formation à droite, expériences sur une ligne', () => {
  const r = sample(); r.identity.phone = '06 00 00 00 00';
  const h = cvHtml(r, TEMPLATES.find(t => t.id === 'con-P7'));
  assert.match(h, /class="p-about"><h4>À propos de moi<\/h4><p>Manager de terrain/);
  assert.match(h, /<strong>Responsable de magasin<\/strong>, Maison &amp; Vie, Toulouse — 02\/2019 – aujourd’hui/);
  assert.ok(h.indexOf('class="p-side"') < h.indexOf('Formation'));
  assert.match(h, /p-ph p-ph-ini">ML</);
});
