import { test } from 'node:test';
import assert from 'node:assert/strict';
import { OFFERS, FREE_AI, passWindow, aiLimit, allows, priceLabel, isOffer } from '../netlify/lib/plans.mjs';

const D = s => new Date(s);
test('offres : prix fixés côté serveur', () => {
  assert.equal(OFFERS.plus.amountCents, 290); assert.equal(OFFERS.pro.amountCents, 590);
  assert.equal(OFFERS.plus.days, 30); assert.equal(FREE_AI, 3);
  assert.equal(priceLabel('plus'), '2,90 €'); assert.equal(priceLabel('pro'), '5,90 €');
});
test('pass : commence maintenant sans pass actif', () => {
  const w = passWindow([], 'plus', D('2026-12-03T10:00:00Z'));
  assert.equal(w.starts_at, '2026-12-03T10:00:00.000Z'); assert.equal(w.ends_at, '2027-01-02T10:00:00.000Z');
});
test('pass : même offre déjà active → à la suite', () => {
  const w = passWindow([{ offer: 'plus', starts_at: '2026-12-01T00:00:00Z', ends_at: '2026-12-31T00:00:00Z' }], 'plus', D('2026-12-03T10:00:00Z'));
  assert.equal(w.starts_at, '2026-12-31T00:00:00.000Z'); assert.equal(w.ends_at, '2027-01-30T00:00:00.000Z');
});
test('pass : Pro acheté pendant un Plus → tout de suite ; Plus pendant un Pro → après le Pro', () => {
  const now = D('2026-12-03T10:00:00Z');
  assert.equal(passWindow([{ offer: 'plus', starts_at: '2026-12-01T00:00:00Z', ends_at: '2026-12-31T00:00:00Z' }], 'pro', now).starts_at, now.toISOString());
  assert.equal(passWindow([{ offer: 'pro', starts_at: '2026-12-01T00:00:00Z', ends_at: '2026-12-31T00:00:00Z' }], 'plus', now).starts_at, '2026-12-31T00:00:00.000Z');
});
test('pass expiré ignoré', () => {
  const now = D('2026-12-03T10:00:00Z');
  assert.equal(passWindow([{ offer: 'plus', starts_at: '2026-10-01T00:00:00Z', ends_at: '2026-10-31T00:00:00Z' }], 'plus', now).starts_at, now.toISOString());
});
test('droits par offre', () => {
  assert.equal(aiLimit(null), 3); assert.equal(aiLimit('plus'), 50); assert.equal(aiLimit('pro'), 200);
  assert.ok(allows(null, 'reformulate')); assert.ok(!allows(null, 'letter')); assert.ok(!allows(null, 'analysis')); assert.ok(!allows(null, 'applications'));
  assert.ok(allows('plus', 'letter')); assert.ok(!allows('plus', 'analysis')); assert.ok(!allows('plus', 'applications'));
  assert.ok(allows('pro', 'letter') && allows('pro', 'analysis') && allows('pro', 'applications'));
  assert.ok(!allows('pro', 'inconnu'));
});

test('offre reconnue : seulement plus et pro, jamais une propriété héritée', () => {
  assert.equal(isOffer('plus'), true); assert.equal(isOffer('pro'), true);
  for (const x of ['constructor', 'toString', '__proto__', 'hasOwnProperty', '', undefined, 3]) assert.equal(isOffer(x), false, String(x));
});

test('recherche d’entreprises : Plus et Pro seulement', () => {
  assert.equal(allows(null, 'companies'), false);
  assert.equal(allows('plus', 'companies'), true);
  assert.equal(allows('pro', 'companies'), true);
});
