import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadScripts } from './helpers/load.mjs';

const { XMS_ADMIN } = loadScripts(['assets/js/admin.js']);

test('rendu liste : e-mail échappé, offre et compteurs', () => {
  const html = XMS_ADMIN.membersHtml({ total: 1, page: 1, pageSize: 50, members: [{ id: 'u1', email: '<b>@x', first_name: 'Léa', created_at: '2026-12-01T10:00:00Z', offer: 'pro', ends_at: '2027-01-01T00:00:00Z', resumes: 3, letters: 2, ai: 14, banned_until: null }] }, '');
  assert.ok(html.includes('&lt;b&gt;@x')); assert.ok(!html.includes('<b>@x'));
  assert.match(html, /Pro/); assert.match(html, />3</); assert.match(html, />14</);
  assert.match(html, /1 membre/);
});

test('rendu 403 : Accès réservé', () => {
  assert.match(XMS_ADMIN.deniedHtml(), /Accès réservé/);
});

test('fiche : pas de contenu de CV, actions présentes', () => {
  const html = XMS_ADMIN.memberHtml({ member: { id: 'u1', email: 'lea@x.fr', first_name: 'Léa', created_at: '2026-12-01T10:00:00Z', offer: null, ends_at: null, resumes: 1, letters: 0, ai: 0, banned_until: null }, orders: [{ id: 'o1', offer: 'plus', amount_cents: 290, status: 'PAID', created_at: '2026-12-02T10:00:00Z' }], passes: [] });
  assert.match(html, /Offrir un pass/); assert.match(html, /Bloquer/); assert.match(html, /Supprimer/);
  assert.match(html, /Marquer remboursée/); assert.match(html, /2,90/);
});

test('accès de test : trois choix, offre en cours marquée', () => {
  const html = XMS_ADMIN.testAccessHtml('plus');
  for (const l of ['Essentiel', 'Plus', 'Pro']) assert.match(html, new RegExp(`data-test-plan="${l.toLowerCase()}"`));
  assert.match(html, /aria-pressed="true"[^>]*data-test-plan="plus"|data-test-plan="plus"[^>]*aria-pressed="true"/);
});

const T = { days: 7, total: 4992, previous: 0, daily: [{ day: '2026-11-27', views: 0 }, { day: '2026-12-01', views: 1677 }], pages: [{ path: '/cv/vendeur/', views: 120 }, { path: '/#offres', views: 80 }], sources: [{ source: 'Google', views: 300 }, { source: '<b>x.fr', views: 2 }] };

test('trafic : cartes, évolution indisponible si période précédente vide', () => {
  const html = XMS_ADMIN.trafficHtml(T);
  assert.match(html, /4\u202f?992|4 992|4992/); assert.match(html, /Période précédente/);
  assert.match(html, /Comparaison disponible après la première période/);
  assert.match(html, /27\/11/); assert.match(html, /01\/12/);
  assert.match(html, /\/cv\/vendeur\//); assert.match(html, /Offres/);
  assert.ok(html.includes('&lt;b&gt;x.fr')); assert.ok(!html.includes('<b>x.fr'));
});

test('trafic : évolution en pourcentage', () => {
  assert.match(XMS_ADMIN.trafficHtml({ ...T, total: 150, previous: 100 }), /\+50\s?%/);
  assert.match(XMS_ADMIN.trafficHtml({ ...T, total: 50, previous: 100 }), /−50\s?%|-50\s?%/);
});

test('éditeur de guides : choix de la rubrique, « Trouver un emploi » par défaut', () => {
  const A = XMS_ADMIN;
  const data = [{ slug: 'a', category: 'lettre', title: 'A', description: 'd', intro: 'i', sections: [{ h2: 'h', paragraphs: ['p'] }] }, { slug: 'b', title: 'B', description: 'd', intro: 'i', sections: [{ h2: 'h', paragraphs: ['p'] }] }];
  const h = JSON.parse(JSON.stringify(A.seoFormHtml('guides', data, 0))).html;
  assert.match(h, /<select id="f_cat" data-path="0\.category" data-kind="input">/);
  assert.match(h, /<option value="lettre" selected>Lettre de motivation<\/option>/);
  assert.match(A.seoFormHtml('guides', data, 1).html, /<option value="emploi" selected>Trouver un emploi<\/option>/);
});
