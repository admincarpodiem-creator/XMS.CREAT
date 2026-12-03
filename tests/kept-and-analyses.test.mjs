import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadScripts } from './helpers/load.mjs';
import { lbbItem } from '../netlify/lib/lbb.mjs';

const w = loadScripts(['assets/js/content.js', 'assets/js/companies.js', 'assets/js/config.js', 'assets/js/offers.js', 'assets/js/pro.js'], { URL, URLSearchParams });
const C = w.XMS_COMPANIES, P = w.XMS_PRO;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

test('La Bonne Boîte : coordonnées gardées seulement si elles sont valides', () => {
  const ok = lbbItem({ siret: 12345678900012, company_name: ' Boulangerie ', email: 'rh@boulangerie.fr', phone: '04 78 00 00 00', website: 'www.boulangerie.fr', is_high_potential: true, extra: 'x' });
  assert.equal(ok.siret, '12345678900012'); assert.equal(ok.company_name, 'Boulangerie');
  assert.equal(ok.email, 'rh@boulangerie.fr'); assert.equal(ok.phone, '04 78 00 00 00'); assert.equal(ok.website, 'https://www.boulangerie.fr');
  assert.equal(ok.is_high_potential, true); assert.equal('extra' in ok, false);
  const bad = lbbItem({ siret: '1', email: 'pas un mail', phone: 'appelez-nous', website: 'javascript:alert(1)' });
  assert.equal(bad.email, null); assert.equal(bad.phone, null); assert.equal(bad.website, null);
  assert.equal(lbbItem({}).siret, null);
});

test('fiche officielle : établissement (14 chiffres) ou entreprise (9 chiffres)', () => {
  assert.equal(C.officialUrl('12345678900012'), 'https://annuaire-entreprises.data.gouv.fr/etablissement/12345678900012');
  assert.equal(C.officialUrl('123456789'), 'https://annuaire-entreprises.data.gouv.fr/entreprise/123456789');
  assert.equal(C.officialUrl('abc'), '');
});

test('carte : coordonnées, « Garder », « Gardée », carte gardée avec « Retirer »', () => {
  const c = { siret: '12345678900012', name: 'A', address: '69007 Lyon', activity: 'x', size: 'y', phone: '04 78 00 00 00', email: 'a@b.fr', website: 'https://a.fr/"x' };
  const h = C.cardHtml(c, esc, { keep: true });
  assert.match(h, /href="tel:0478000000"/); assert.match(h, /mailto:a@b.fr/); assert.ok(h.includes('https://a.fr/&quot;x')); assert.match(h, /Fiche officielle/);
  assert.match(h, /data-keep="12345678900012">Garder</);
  assert.match(C.cardHtml(c, esc, { keep: true, kept: true }), /disabled>Gardée ✓/);
  const s = C.cardHtml({ ...c, job: 'Vendeur' }, esc, { saved: true, track: false });
  assert.match(s, /data-unkeep=/); assert.doesNotMatch(s, /data-keep=/); assert.doesNotMatch(s, /data-track=/); assert.match(s, /recherche « Vendeur »/);
  assert.doesNotMatch(C.cardHtml(c, esc), /data-keep=|data-unkeep=/); // par défaut : comme avant
});

test('analyse : intitulé tiré de l’annonce, liste échappée', () => {
  assert.equal(P.adTitle('\n\n  Vendeur(se) H/F — Boulangerie Martin  \nCDI à Lyon'), 'Vendeur(se) H/F — Boulangerie Martin');
  const long = 'Assistant administratif polyvalent pour cabinet comptable en pleine croissance situé au centre de Lyon avec possibilité de télétravail';
  const t = P.adTitle(long); assert.ok(t.endsWith('…')); assert.ok(t.length <= 91);
  assert.equal(P.adTitle(''), 'Annonce');
  const h = P.savedAnalysesHtml([{ id: 'a1', title: '<b>Poste</b>', score: 72, resume_title: 'Mon CV', created_at: '2026-12-03T10:00:00Z', result: { score: 72, presents: ['x'], manquants: [], conseils: [] } }]);
  assert.ok(h.includes('&lt;b&gt;Poste')); assert.match(h, /score-bon/); assert.match(h, /data-reuse/); assert.match(h, /data-del-an/);
  assert.match(P.savedAnalysesHtml([]), /enregistrées ici/);
});
