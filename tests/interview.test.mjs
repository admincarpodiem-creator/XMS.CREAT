import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadScripts } from './helpers/load.mjs';

const { XMS_INTERVIEW, XMS_ROUTES } = loadScripts(['assets/js/routes.js', 'assets/js/interview.js']);
const count = (s, re) => (s.match(re) || []).length;

test('page Entretien réservée aux comptes', () => {
  assert.deepEqual({ ...XMS_ROUTES.resolve('#entretien', false) }, { view: 'connexion', redirect: '#connexion', after: '#entretien' });
  assert.deepEqual({ ...XMS_ROUTES.resolve('#entretien', true) }, { view: 'entretien' });
});
test('trois niveaux', () => {
  assert.equal(JSON.stringify(XMS_INTERVIEW.VIDEOS.map(v => v.level)), '[1,2,3]');
});
test('compte gratuit : niveau 1 lisible, niveaux 2 et 3 verrouillés sans adresse de vidéo', () => {
  const h = XMS_INTERVIEW.pageHtml({ paid: false });
  assert.equal(count(h, /<video /g), 1);
  assert.match(h, /entretiens-public\/niveau-1\.mp4/);
  assert.doesNotMatch(h, /niveau-[23]\.mp4/);
  assert.equal(count(h, /Réservé aux offres Plus et Pro/g), 2);
});
test('pass Plus ou Pro : trois lecteurs, les niveaux 2 et 3 attendent leur lien signé', () => {
  const h = XMS_INTERVIEW.pageHtml({ paid: true });
  assert.equal(count(h, /<video /g), 3);
  assert.equal(count(h, /<video [^>]* src=/g), 1);
  assert.doesNotMatch(h, /Réservé aux offres/);
});
