// Recherche d’entreprises : annuaire public des entreprises (État) et API Géo.
(() => {
  const API = 'https://recherche-entreprises.api.gouv.fr/search';
  const GEO = 'https://geo.api.gouv.fr/communes';
  const EMPLOYERS = '01,02,03,11,12,21,22,31,32,41,42,51,52,53';

  const NAF_LABELS = Object.freeze({
    '47.11B': 'Commerce d’alimentation générale', '47.11C': 'Supérette', '47.11D': 'Supermarché', '47.11F': 'Hypermarché',
    '47.19A': 'Grand magasin', '47.19B': 'Magasin non spécialisé', '47.24Z': 'Boulangerie, pâtisserie (vente)', '47.41Z': 'Magasin informatique',
    '47.43Z': 'Magasin audio et vidéo', '47.51Z': 'Magasin de textiles', '47.54Z': 'Magasin d’électroménager', '47.59A': 'Magasin de meubles',
    '47.59B': 'Magasin d’équipement de la maison', '47.64Z': 'Magasin d’articles de sport', '47.65Z': 'Magasin de jeux et jouets',
    '47.71Z': 'Magasin d’habillement', '47.72A': 'Magasin de chaussures', '47.75Z': 'Parfumerie, produits de beauté',
    '56.10A': 'Restauration traditionnelle', '56.10B': 'Cafétéria, libre-service', '56.10C': 'Restauration rapide', '56.21Z': 'Traiteur, services événementiels',
    '56.29A': 'Restauration collective sous contrat', '56.29B': 'Restauration collective', '56.30Z': 'Café, bar', '55.10Z': 'Hôtel',
    '88.10A': 'Aide à domicile', '88.10B': 'Accueil et accompagnement d’adultes', '88.91A': 'Accueil de jeunes enfants', '88.91B': 'Accueil d’enfants handicapés',
    '87.10A': 'Maison de retraite médicalisée (EHPAD)', '87.10B': 'Hébergement médicalisé d’enfants', '87.30A': 'Hébergement de personnes âgées',
    '86.10Z': 'Hôpital, clinique', '86.90D': 'Soins infirmiers',
    '41.20A': 'Construction de maisons', '41.20B': 'Construction de bâtiments', '43.21A': 'Installation électrique', '43.22A': 'Plomberie',
    '43.22B': 'Chauffage, climatisation', '43.31Z': 'Plâtrerie', '43.32A': 'Menuiserie', '43.34Z': 'Peinture et vitrerie',
    '43.39Z': 'Finition de bâtiments', '43.99C': 'Maçonnerie, gros œuvre', '43.99D': 'Travaux spécialisés de construction',
    '81.21Z': 'Nettoyage courant de bâtiments', '81.22Z': 'Nettoyage industriel', '81.29A': 'Désinfection, désinsectisation', '81.29B': 'Autres activités de nettoyage',
    '52.10A': 'Entreposage frigorifique', '52.10B': 'Entreposage, entrepôt', '52.29A': 'Messagerie, fret express', '52.29B': 'Affrètement, organisation des transports',
    '49.41A': 'Transport routier de marchandises', '49.41B': 'Transport routier de proximité', '53.20Z': 'Livraison, coursiers', '46.90Z': 'Commerce de gros',
    '69.10Z': 'Activités juridiques', '69.20Z': 'Expertise comptable', '70.22Z': 'Conseil aux entreprises', '78.10Z': 'Agence de placement',
    '78.20Z': 'Travail temporaire (intérim)', '82.11Z': 'Services administratifs', '82.19Z': 'Secrétariat, travaux de bureau', '68.31Z': 'Agence immobilière',
    '62.01Z': 'Programmation informatique', '62.02A': 'Conseil en informatique', '62.02B': 'Maintenance informatique', '62.03Z': 'Gestion d’installations informatiques',
    '62.09Z': 'Autres services informatiques', '63.11Z': 'Hébergement et traitement de données', '63.12Z': 'Portails internet', '95.11Z': 'Réparation d’ordinateurs'
  });

  const SECTORS = {
    vente: ['47.11B', '47.11C', '47.11D', '47.11F', '47.19A', '47.19B', '47.24Z', '47.41Z', '47.43Z', '47.51Z', '47.54Z', '47.59A', '47.59B', '47.64Z', '47.65Z', '47.71Z', '47.72A', '47.75Z'],
    restauration: ['56.10A', '56.10B', '56.10C', '56.21Z', '56.29A', '56.29B', '56.30Z', '55.10Z'],
    care: ['88.10A', '88.10B', '88.91A', '88.91B', '87.10A', '87.10B', '87.30A', '86.10Z', '86.90D'],
    btp: ['41.20A', '41.20B', '43.21A', '43.22A', '43.22B', '43.31Z', '43.32A', '43.34Z', '43.39Z', '43.99C', '43.99D'],
    proprete: ['81.21Z', '81.22Z', '81.29A', '81.29B'],
    logistique: ['52.10A', '52.10B', '52.29A', '52.29B', '49.41A', '49.41B', '53.20Z', '46.90Z'],
    administratif: ['69.10Z', '69.20Z', '70.22Z', '78.10Z', '78.20Z', '82.11Z', '82.19Z', '68.31Z'],
    informatique: ['62.01Z', '62.02A', '62.02B', '62.03Z', '62.09Z', '63.11Z', '63.12Z', '95.11Z']
  };
  SECTORS['aide-personne'] = SECTORS.care; SECTORS.sante = SECTORS.care;
  const WAREHOUSE = ['52.10A', '52.10B', '52.29A', '46.90Z'], HEALTH = ['86.10Z', '87.10A', '87.10B', '87.30A'];
  const JOBS = {
    electricien: ['43.21A'], plombier: ['43.22A', '43.22B'], peintre: ['43.34Z'], macon: ['41.20A', '41.20B', '43.99C'],
    'employe-restauration-rapide': ['56.10C'], 'chauffeur-livreur': ['49.41A', '49.41B', '53.20Z', '52.29A'],
    cariste: WAREHOUSE, 'preparateur-commandes': WAREHOUSE, magasinier: WAREHOUSE, comptable: ['69.20Z'],
    'garde-enfants': ['88.91A', '88.91B'], 'aide-domicile': ['88.10A', '88.10B'], 'auxiliaire-vie': ['88.10A', '88.10B'],
    'aide-soignant': HEALTH, ash: HEALTH, infirmier: HEALTH,
    'developpeur-web': ['62.01Z', '62.02A', '63.11Z', '63.12Z'], 'technicien-support': ['62.02B', '62.03Z', '62.09Z', '95.11Z']
  };
  // Codes métier France Travail (ROME) pour La Bonne Boîte.
  const ROME = {
    vendeur: ['D1214', 'D1211', 'D1106'], caissier: ['D1505'], 'conseiller-clientele': ['D1401', 'D1408'], 'employe-libre-service': ['D1507'],
    serveur: ['G1803'], 'commis-cuisine': ['G1602'], cuisinier: ['G1602'], plongeur: ['G1605'], 'employe-restauration-rapide': ['G1603'],
    'aide-domicile': ['K1304', 'K1302'], 'auxiliaire-vie': ['K1302'], 'garde-enfants': ['K1303'], 'agent-entretien': ['K2204'],
    macon: ['F1703'], electricien: ['F1602'], plombier: ['F1603'], peintre: ['F1606'], manoeuvre: ['F1704'],
    'preparateur-commandes': ['N1103'], cariste: ['N1101'], 'chauffeur-livreur': ['N4105'], magasinier: ['N1103'],
    secretaire: ['M1607'], 'assistant-administratif': ['M1602'], comptable: ['M1203'], 'agent-accueil': ['M1601'],
    'aide-soignant': ['J1501'], infirmier: ['J1506'], ash: ['J1301'], 'developpeur-web': ['M1805'], 'technicien-support': ['I1401']
  };
  const SECTOR_FAMILIES = { vente: ['vente'], restauration: ['restauration'], care: ['aide-personne', 'sante'], btp: ['btp'], proprete: ['proprete'], logistique: ['logistique'], administratif: ['administratif'], informatique: ['informatique'] };
  function romeFor(sectorId, jobId) {
    if (jobId && ROME[jobId]) return [...ROME[jobId]];
    const fams = SECTOR_FAMILIES[sectorId];
    if (!fams) return [];
    const jobs = (window.XMS_DATA?.JOBS || []).filter(j => fams.includes(j.family));
    return [...new Set(jobs.flatMap(j => ROME[j.id] || []))];
  }
  // Famille de chaque métier de content.js, pour les métiers sans codes propres.
  const familyOf = id => (window.XMS_DATA?.JOBS || []).find(j => j.id === id)?.family;

  function nafFor(sectorId, jobId) {
    if (jobId && JOBS[jobId]) return [...JOBS[jobId]];
    const fam = jobId && familyOf(jobId);
    if (sectorId && sectorId !== 'all' && SECTORS[sectorId]) return [...SECTORS[sectorId]];
    return fam && SECTORS[fam] ? [...SECTORS[fam]] : [];
  }

  function parseLocation(text) {
    const t = String(text || '').trim();
    if (!t) return null;
    const cp = t.match(/\b\d{5}\b/);
    if (cp) return { code_postal: cp[0] };
    if (/^(\d{2}|2[AB]|97\d)$/i.test(t)) return { departement: t.toUpperCase() };
    return { city: t };
  }

  function buildSearchUrl({ naf = [], q = '', place = {}, page = 1 }) {
    const p = new URLSearchParams();
    if (naf.length) p.set('activite_principale', naf.join(','));
    else if (q) p.set('q', q);
    for (const k of ['code_postal', 'departement', 'code_commune']) if (place[k]) p.set(k, place[k]);
    p.set('etat_administratif', 'A');
    p.set('tranche_effectif_salarie', EMPLOYERS);
    p.set('per_page', '25');
    p.set('page', String(page));
    return API + '?' + p.toString();
  }

  const SIZE = [['01', '1 ou 2 salariés'], ['02', '3 à 5 salariés'], ['03', '6 à 9 salariés'], ['11', '10 à 19 salariés'], ['12', '20 à 49 salariés'], ['21', '50 à 99 salariés'], ['22', '100 à 199 salariés'], ['31', '200 à 499 salariés'], ['32', '200 à 499 salariés']];
  const sizeRank = code => { const n = parseInt(code, 10); return Number.isFinite(n) ? n : 0; };
  function sizeLabel(code) {
    const hit = SIZE.find(([c]) => c === code);
    if (hit) return hit[1];
    return /^(4\d|5\d)$/.test(code || '') ? '500 salariés et plus' : 'Effectif non précisé';
  }

  const inPlace = (e, place) => place && (
    (place.code_postal && place.code_postal.split(',').includes(e.code_postal)) ||
    (place.departement && String(e.code_postal || '').startsWith(place.departement.replace(/^2[AB]$/, '20'))) ||
    (place.code_commune && e.commune === place.code_commune));

  function toCards(json, place) {
    const seen = new Set(), cards = [];
    for (const r of (json && json.results) || []) {
      const all = r.matching_etablissements || [], list = all.filter(e => e.etat_administratif !== 'F');
      if (all.length && !list.length) continue; // seul l’établissement de la zone est fermé
      const e = list.find(x => inPlace(x, place)) || list[0] || r.siege || {};
      const siret = e.siret || r.siren;
      if (!siret || seen.has(siret)) continue;
      seen.add(siret);
      const code = e.activite_principale || r.activite_principale || '';
      const size = e.tranche_effectif_salarie || r.tranche_effectif_salarie || '';
      cards.push({ siret, name: r.nom_complet || r.nom_raison_sociale || 'Entreprise', address: e.adresse || '', activity: NAF_LABELS[code] || 'Activité ' + code, size: sizeLabel(size), sizeRank: sizeRank(size) });
    }
    return cards.sort((a, b) => b.sizeRank - a.sizeRank);
  }

  const fail = kind => Object.assign(new Error(kind), { kind });
  async function getJson(url, fetchFn) {
    let res;
    try { res = await fetchFn(url, { headers: { Accept: 'application/json' } }); } catch (e) { throw fail('network'); }
    if (!res || !res.ok) throw fail('network');
    try { return await res.json(); } catch (e) { throw fail('network'); }
  }

  async function geoCommune(place, fetchFn) {
    const p = place.city ? { nom: place.city } : { codePostal: place.code_postal.split(',')[0] };
    const q = new URLSearchParams({ ...p, fields: 'nom,code,codesPostaux', boost: 'population', limit: '1' });
    const towns = await getJson(GEO + '?' + q.toString(), fetchFn);
    return Array.isArray(towns) && towns.length ? towns[0] : null;
  }

  async function annuaire({ naf, q, place, placeLabel, page }, fetchFn) {
    const json = await getJson(buildSearchUrl({ naf, q, place, page }), fetchFn);
    return { source: 'annuaire', cards: toCards(json, place), page, totalPages: json.total_pages || 0, total: json.total_results || 0, placeLabel };
  }

  async function search({ sectorId = 'all', jobId = '', profession = '', location = '', page = 1, source = '' }, fetchFn, { getToken } = {}) {
    const naf = nafFor(sectorId, jobId), romes = romeFor(sectorId, jobId);
    const q = String(profession || '').trim();
    if (!naf.length && !romes.length && !q) throw fail('empty-query');
    let place = parseLocation(location), placeLabel = String(location || '').trim();
    if (!place) throw fail('place-not-found');
    const tryLbb = romes.length && !place.departement && source !== 'annuaire' && getToken;
    const token = tryLbb ? await getToken().catch(() => null) : null;
    let town = null;
    if (place.city || (token && place.code_postal)) {
      town = await geoCommune(place, fetchFn);
      if (!town && place.city) throw fail('place-not-found');
      if (town) placeLabel = place.city ? town.nom : `${town.nom} (${place.code_postal})`;
      if (town && place.city) { const cps = town.codesPostaux || []; place = cps.length ? { code_postal: cps.join(',') } : { code_commune: town.code }; }
    }
    if (token && town) {
      const p = new URLSearchParams({ rome: romes.join(','), citycode: town.code, distance: '10', page: String(page) });
      try {
        const res = await fetchFn('/api/entreprises?' + p.toString(), { headers: { Authorization: 'Bearer ' + token } });
        if (res && res.status === 402) throw fail('upgrade'); // réservé aux offres Plus et Pro
        if (res && res.ok) {
          const body = await res.json();
          const cards = lbbCards(body);
          if (cards.length || page > 1) return { source: 'lbb', cards, page, totalPages: Math.ceil((body.hits || 0) / (body.pageSize || 25)), total: body.hits || 0, placeLabel };
        }
      } catch (e) { if (e && e.kind === 'upgrade') throw e; /* secours : annuaire */ }
      if (page > 1) page = 1;
    }
    if (!naf.length && !q) throw fail('empty-query');
    return annuaire({ naf, q, place, placeLabel, page }, fetchFn);
  }


  function lbbCards(body) {
    return ((body && body.items) || []).filter(i => i.siret).map(i => {
      const name = [i.company_name, i.office_name].filter(Boolean).join(' — ') || 'Entreprise';
      const address = [i.postcode, i.city].filter(Boolean).join(' ');
      const min = i.headcount_min, max = i.headcount_max;
      const size = min != null && max != null ? `${min} à ${max} salariés` : 'Effectif non précisé';
      return { siret: String(i.siret), name, address: i.address || address, mapQuery: `${name} ${i.address || address}`, activity: i.naf_label || 'Activité non précisée', size, sizeRank: max || 0, hiring: !!i.is_high_potential, email: i.email || null, phone: i.phone || null, website: i.website || null };
    });
  }

  /** Fiche officielle de l'établissement (annuaire des entreprises de l'État). */
  const officialUrl = siret => /^\d{14}$/.test(siret) ? `https://annuaire-entreprises.data.gouv.fr/etablissement/${siret}` : /^\d{9}$/.test(siret) ? `https://annuaire-entreprises.data.gouv.fr/entreprise/${siret}` : '';
  const contactsHtml = (c, esc) => {
    const bits = [];
    if (c.phone) bits.push(`<a href="tel:${esc(String(c.phone).replace(/[^\d+]/g, ''))}">${esc(c.phone)}</a>`);
    if (c.email) bits.push(`<a href="mailto:${esc(c.email)}">${esc(c.email)}</a>`);
    if (c.website) bits.push(`<a href="${esc(c.website)}" target="_blank" rel="noopener noreferrer">Site de l’entreprise <span aria-hidden="true">↗</span></a>`);
    const off = officialUrl(c.siret);
    if (off) bits.push(`<a href="${esc(off)}" target="_blank" rel="noopener noreferrer">Fiche officielle <span aria-hidden="true">↗</span></a>`);
    return bits.length ? `<p class="company-contacts">${bits.join('<span aria-hidden="true"> · </span>')}</p>` : '';
  };
  /** Carte d'entreprise. keep : bouton « Garder » ; kept : déjà gardée ; saved : carte de la liste gardée (bouton « Retirer »). */
  const cardHtml = (c, esc, { track = true, keep = false, kept = false, saved = false } = {}) => `<article class="company-card${saved ? ' company-card-saved' : ''}" data-siret="${esc(c.siret)}"><div><h3>${esc(c.name)}${c.hiring ? ' <span class="badge-hiring">Recrute souvent</span>' : ''}</h3><p>${esc(c.address)}</p><p class="hint">${esc(c.activity)}${c.size ? ' · ' + esc(c.size) : ''}${saved && c.job ? ' · recherche « ' + esc(c.job) + ' »' : ''}</p>${contactsHtml(c, esc)}</div><div class="company-card-actions"><button class="btn primary" type="button" data-letter="${esc(c.siret)}">Écrire ma lettre pour cette entreprise</button>${keep ? `<button class="btn" type="button" data-keep="${esc(c.siret)}"${kept ? ' disabled' : ''}>${kept ? 'Gardée ✓' : 'Garder'}</button>` : ''}${track ? `<button class="btn" type="button" data-track="${esc(c.siret)}">Ajouter au suivi</button>` : ''}<a class="btn" href="https://www.openstreetmap.org/search?query=${encodeURIComponent(c.mapQuery || c.address)}" target="_blank" rel="noopener noreferrer">Plan <span aria-hidden="true">↗</span></a>${saved ? `<button class="btn link" type="button" data-unkeep="${esc(c.siret)}">Retirer</button>` : ''}</div></article>`;

  window.XMS_COMPANIES = Object.freeze({ NAF_LABELS, nafFor, parseLocation, buildSearchUrl, toCards, sizeLabel, search, cardHtml, romeFor, lbbCards, officialUrl });
})();
