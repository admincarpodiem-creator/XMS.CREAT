import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadScripts } from './helpers/load.mjs';

const { XMS_ROUTES } = loadScripts(['assets/js/routes.js']);
const r = (h, l) => ({ ...XMS_ROUTES.resolve(h, l) });

test('visiteur sans adresse : page publique', () => assert.deepEqual(r('', false), { view: 'accueil' }));
test('connecté sur l’accueil : renvoyé vers l’espace', () => assert.deepEqual(r('#accueil', true), { view: 'espace', redirect: '#espace' }));
test('visiteur sur l’onglet CV : connexion puis retour', () => assert.deepEqual(r('#espace-cv', false), { view: 'connexion', redirect: '#connexion', after: '#espace-cv' }));
test('Bilan et Entretien réservés aux comptes', () => {
  for (const p of ['bilan', 'entretien']) {
    assert.deepEqual(r('#' + p, false), { view: 'connexion', redirect: '#connexion', after: '#' + p });
    assert.deepEqual(r('#' + p, true), { view: p });
  }
});
test('Entreprises réservées aux comptes', () => {
  assert.deepEqual(r('#entreprises', false), { view: 'connexion', redirect: '#connexion', after: '#entreprises' });
});
test('connecté sur l’inscription : renvoyé vers le CV', () => assert.deepEqual(r('#inscription', true), { view: 'espace-cv', redirect: '#espace-cv' }));
test('ancienne adresse, connecté : nouvelle adresse', () => assert.deepEqual(r('#assistant', true), { view: 'espace-cv', redirect: '#espace-cv' }));
test('ancienne adresse, visiteur : connexion puis nouvelle adresse', () => assert.deepEqual(r('#tableau', false), { view: 'connexion', redirect: '#connexion', after: '#espace' }));
test('pages légales ouvertes à tous', () => assert.deepEqual(r('#mentions', false), { view: 'mentions' }));
test('adresse inconnue', () => {
  assert.deepEqual(r('#inconnu', true), { view: 'espace', redirect: '#espace' });
  assert.deepEqual(r('#inconnu', false), { view: 'accueil', redirect: '#accueil' });
});
test('page de connexion déjà ouverte : pas de redirection', () => assert.deepEqual(r('#connexion', false), { view: 'connexion' }));
test('offres et CGV publiques ; paiement, analyse et candidatures réservés', () => {
  assert.deepEqual(r('#offres', false), { view: 'offres' });
  assert.deepEqual(r('#cgv', false), { view: 'cgv' });
  for (const p of ['paiement-plus', 'paiement-pro', 'espace-analyse', 'candidatures'])
    assert.deepEqual(r('#' + p, false), { view: 'connexion', redirect: '#connexion', after: '#' + p });
  assert.deepEqual(r('#offres', true), { view: 'offres' });
});
test('#admin réservé aux comptes', () => {
  assert.deepEqual(r('#admin', false), { view: 'connexion', redirect: '#connexion', after: '#admin' });
  assert.deepEqual(r('#admin', true), { view: 'admin' });
});
