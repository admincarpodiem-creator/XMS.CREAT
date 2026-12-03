// Offres XMS.CREAT : prix et droits. Source unique côté serveur.
export const OFFERS = Object.freeze({
  plus: Object.freeze({ id: 'plus', name: 'Plus', amountCents: 290, days: 30, ai: 50 }),
  pro: Object.freeze({ id: 'pro', name: 'Pro', amountCents: 590, days: 30, ai: 200 })
});
export const FREE_AI = 3;
const FEATURES = { reformulate: [null, 'plus', 'pro'], letter: ['plus', 'pro'], analysis: ['pro'], applications: ['pro'], companies: ['plus', 'pro'] };
const DAY = 86_400_000;

/** Vrai seulement pour une offre vendue (« plus », « pro ») ; jamais pour une propriété héritée comme « constructor ». */
export const isOffer = x => typeof x === 'string' && Object.hasOwn(OFFERS, x);
export const priceLabel = offer => (OFFERS[offer].amountCents / 100).toFixed(2).replace('.', ',') + ' €';
export const aiLimit = plan => (plan && OFFERS[plan] ? OFFERS[plan].ai : FREE_AI);
export const allows = (plan, feature) => (FEATURES[feature] || []).includes(plan || null);

/** Période d'un nouveau pass, selon les pass existants (actifs ou à venir). */
export function passWindow(passes, offer, now = new Date()) {
  const t = now.getTime();
  // Un Plus attend la fin de tout pass en cours ; un Pro n'attend que les Pro.
  const blocking = (passes || []).filter(p => new Date(p.ends_at).getTime() > t && (offer === 'plus' || p.offer === 'pro'));
  const start = Math.max(t, ...blocking.map(p => new Date(p.ends_at).getTime()));
  return { starts_at: new Date(start).toISOString(), ends_at: new Date(start + OFFERS[offer].days * DAY).toISOString() };
}
