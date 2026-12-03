import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadScripts } from './helpers/load.mjs';
import { OFFERS as SERVER } from '../netlify/lib/plans.mjs';

const w = loadScripts(['assets/js/config.js', 'assets/js/offers.js', 'assets/js/pro.js']);
const O = w.XMS_OFFERS, P = w.XMS_PRO;

test('prix affichés = prix du serveur', () => {
  assert.equal(O.OFFERS.plus.cents, SERVER.plus.amountCents); assert.equal(O.OFFERS.pro.cents, SERVER.pro.amountCents);
  assert.equal(O.OFFERS.plus.ai, SERVER.plus.ai); assert.equal(O.OFFERS.pro.ai, SERVER.pro.ai);
});
test('page Offres : trois offres, sans renouvellement, liens de paiement si connecté', () => {
  const h = O.offersPage(true);
  for (const n of ['Essentiel', 'Plus', 'Pro', '2,90 €', '5,90 €', 'aucun renouvellement', 'art. 293 B']) assert.ok(h.includes(n), n);
  assert.ok(h.includes('href="#paiement-plus"') && h.includes('href="#paiement-pro"'));
  assert.ok(!O.offersPage(false).includes('#paiement-'));
});
test('paiement : deux cases obligatoires et prix', () => {
  const h = O.paymentPageHtml('pro');
  assert.ok(h.includes('id="payCgv"') && h.includes('id="payWaiver"') && h.includes('L221-28') && h.includes('Payer 5,90 €'));
});
test('encart offre', () => {
  assert.match(O.planBoxHtml({ offer: null, ai: { used: 1, limit: 3 } }), /Essentiel[\s\S]*1 utilisée sur 3[\s\S]*#offres/);
  assert.match(O.planBoxHtml({ offer: 'plus', ends_at: '2027-01-02T10:00:00Z', ai: { used: 4, limit: 50 } }), /Plus<\/strong> jusqu’au 2 janvier 2027[\s\S]*#paiement-pro/);
});
test('messages de l’assistant : offre requise ou quota', () => {
  assert.match(O.assistError({ error: 'upgrade', feature: 'letter' }), /offre Plus/);
  assert.match(O.assistError({ error: 'upgrade', feature: 'analysis' }), /offre Pro/);
  assert.match(O.assistError({ error: 'quota', limit: 3 }), /3 aides IA/);
  assert.equal(O.assistError({ error: '<b>' }), '&lt;b&gt;');
});
test('CGV : vendeur, prix, rétractation, aucun renouvellement', () => {
  const h = O.cgvPage();
  for (const n of ['Anthony DEYMIER', '2,90 €', '5,90 €', 'L221-28', 'jamais renouvelé', 'médiateur']) assert.ok(h.includes(n), n);
});
test('CV en texte pour l’analyse ; résultat échappé', () => {
  const t = P.resumeText({ targetJob: { title: 'Vendeuse' }, summary: 'Souriante.', experiences: [{ title: 'Vendeuse', employer: 'Zara', missions: ['Conseil', 'Caisse'] }], skills: ['Vente'], education: [], qualities: [], languages: [] });
  assert.match(t, /Poste visé\s:\sVendeuse/); assert.match(t, /Zara\s:\sConseil\s;\sCaisse/); assert.match(t, /Compétences\s:\sVente/);
  const h = P.analysisHtml({ score: 72, presents: ['<i>x</i>'], manquants: [], conseils: ['Ajouter'] });
  assert.ok(h.includes('&lt;i&gt;') && h.includes('72'));
});

test('CGV : règles de cumul des pass identiques à passWindow, fin de pass détaillée', () => {
  const h = O.cgvPage();
  assert.match(h, /un pass Plus acheté pendant un pass Plus ou Pro, prend effet à la fin du pass en cours/);
  assert.match(h, /un pass Pro acheté pendant un pass Plus prend effet immédiatement/);
  assert.match(h, /3 jours avant la fin/);
  assert.match(h, /restent consultables, sans ajout ni modification/);
});
