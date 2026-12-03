// Mise en forme d'un résultat La Bonne Boîte : seuls les champs utiles, coordonnées nettoyées si la source en donne.
const str = (v, max) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null);
const num = v => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const website = v => { const s = str(v, 300); if (!s) return null; const u = /^https?:\/\//i.test(s) ? s : 'https://' + s; try { const x = new URL(u); return /^https?:$/.test(x.protocol) && x.hostname.includes('.') ? u : null; } catch { return null; } };
const email = v => { const s = str(v, 200); return s && /^[^\s@<>"]+@[^\s@<>"]+\.[a-z]{2,}$/i.test(s) ? s : null; };
const phone = v => { const s = str(typeof v === 'number' ? String(v) : v, 40); return s && /^[+\d][\d .()-]{5,}$/.test(s) ? s : null; };

export function lbbItem(i = {}) {
  return {
    siret: typeof i.siret === 'string' || typeof i.siret === 'number' ? String(i.siret) : null,
    company_name: str(i.company_name, 300), office_name: str(i.office_name, 300), naf_label: str(i.naf_label, 200),
    headcount_min: num(i.headcount_min), headcount_max: num(i.headcount_max),
    city: str(i.city, 100), postcode: str(i.postcode, 10), address: str(i.address, 300),
    is_high_potential: i.is_high_potential === true,
    email: email(i.email), phone: phone(i.phone), website: website(i.website || i.url),
  };
}
