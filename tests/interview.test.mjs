import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadScripts } from './helpers/load.mjs';

const { XMS_INTERVIEW, XMS_ROUTES } = loadScripts(['assets/js/routes.js', 'assets/js/interview.js']);
const count = (s, re) => (s.match(re) || []).length;

test('page Entretien ouverte aux visiteurs et aux comptes', () => {
  assert.deepEqual({ ...XMS_ROUTES.resolve('#entretien', false) }, { view: 'entretien' });
  assert.deepEqual({ ...XMS_ROUTES.resolve('#entretien', true) }, { view: 'entretien' });
});
test('trois niveaux, seul le premier est gratuit', () => {
  assert.equal(JSON.stringify(XMS_INTERVIEW.VIDEOS.map(v => [v.level, v.free])), "[[1,true],[2,false],[3,false]]");
});
test('sans Pro : niveau 1 lisible, niveaux 2 et 3 verrouillés sans adresse de vidéo', () => {
  const h = XMS_INTERVIEW.pageHtml({ pro: false, loggedIn: true });
  assert.equal(count(h, /<video /g), 1);
  assert.match(h, /entretiens-public\/niveau-1\.mp4/);
  assert.doesNotMatch(h, /niveau-[23]\.mp4/);
  assert.equal(count(h, /Réservé à l’offre Pro/g), 2);
});
test('visiteur : invité à se connecter pour les niveaux Pro', () => {
  assert.match(XMS_INTERVIEW.pageHtml({ pro: false, loggedIn: false }), /href="#connexion"/);
});
test('avec Pro : trois lecteurs, les vidéos Pro attendent leur lien signé', () => {
  const h = XMS_INTERVIEW.pageHtml({ pro: true, loggedIn: true });
  assert.equal(count(h, /<video /g), 3);
  assert.equal(count(h, /<video [^>]* src=/g), 1);
  assert.doesNotMatch(h, /Réservé à l’offre Pro/);
});
